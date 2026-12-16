-- =============================================================================
-- 0003 RECIPES: one recipe per product, immutable versions, items, costing
-- =============================================================================
-- A product has one recipe. The recipe has numbered versions. Exactly one version
-- is 'active'. Versions are editable only while 'draft'; once activated they are
-- frozen forever, so production batches / orders that reference a version (plus
-- their own cost snapshots) can never be changed retroactively.
-- =============================================================================

create type public.recipe_version_status as enum ('draft', 'active', 'archived');

create table public.recipes (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  product_id   uuid not null,
  created_at   timestamptz not null default now(),
  unique (business_id, id),
  unique (product_id),
  foreign key (business_id, product_id) references public.products(business_id, id)
);

create table public.recipe_versions (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  recipe_id     uuid not null,
  version_no    int  not null check (version_no > 0),
  status        public.recipe_version_status not null default 'draft',
  yield_qty     numeric(14,4) not null check (yield_qty > 0),   -- product units (e.g. 24 cookies)
  notes         text,
  based_on_id   uuid,                                            -- duplicated from
  created_by    uuid references auth.users(id) default auth.uid(),
  created_at    timestamptz not null default now(),
  activated_at  timestamptz,
  unique (business_id, id),
  unique (recipe_id, version_no),
  foreign key (business_id, recipe_id) references public.recipes(business_id, id)
);
create unique index one_active_version_per_recipe on public.recipe_versions (recipe_id)
  where status = 'active';

create table public.recipe_items (
  id                 uuid primary key default gen_random_uuid(),
  business_id        uuid not null references public.businesses(id),
  recipe_version_id  uuid not null,
  ingredient_id      uuid not null,
  quantity           numeric(14,4) not null check (quantity > 0),
  unit               public.unit not null,
  quantity_base      numeric(14,4) not null,   -- set by trigger, in ingredient base unit
  unique (business_id, id),
  unique (recipe_version_id, ingredient_id),
  foreign key (business_id, recipe_version_id) references public.recipe_versions(business_id, id),
  foreign key (business_id, ingredient_id) references public.ingredients(business_id, id)
);

-- Normalize quantity and freeze non-draft versions.
create or replace function private.recipe_item_guard()
returns trigger language plpgsql as $$
declare st public.recipe_version_status; bu public.unit;
begin
  select status into st from public.recipe_versions
   where id = coalesce(new.recipe_version_id, old.recipe_version_id);
  if st <> 'draft' then
    raise exception 'Recipe version is % and cannot be edited; duplicate it instead', st
      using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  select base_unit into bu from public.ingredients where id = new.ingredient_id;
  new.quantity_base := public.convert_qty(new.quantity, new.unit, bu);
  return new;
end $$;
create trigger trg_recipe_items_guard before insert or update or delete on public.recipe_items
  for each row execute function private.recipe_item_guard();

create or replace function private.recipe_version_guard()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then raise exception 'Only draft versions can be deleted' using errcode = '42501'; end if;
    return old;
  end if;
  if old.status <> 'draft' then
    -- Only allowed change on a frozen version: active -> archived (done by activate fn).
    if not (old.status = 'active' and new.status = 'archived'
            and new.yield_qty = old.yield_qty and new.recipe_id = old.recipe_id) then
      raise exception 'Recipe version % is frozen', old.version_no using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger trg_recipe_versions_guard before update or delete on public.recipe_versions
  for each row execute function private.recipe_version_guard();

-- -----------------------------------------------------------------------------
-- RPCs
-- -----------------------------------------------------------------------------
-- Creates a new draft version (empty or copied from another version).
create or replace function app.create_recipe_version(p_product_id uuid, p_yield numeric, p_copy_from uuid default null, p_notes text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare bid uuid; rid uuid; vno int; vid uuid;
begin
  select business_id into bid from public.products where id = p_product_id;
  if bid is null then raise exception 'Product not found'; end if;
  perform private.assert_member(bid);

  insert into public.recipes (business_id, product_id) values (bid, p_product_id)
  on conflict (product_id) do nothing;
  select id into rid from public.recipes where product_id = p_product_id for update;

  select coalesce(max(version_no), 0) + 1 into vno from public.recipe_versions where recipe_id = rid;
  insert into public.recipe_versions (business_id, recipe_id, version_no, yield_qty, notes, based_on_id)
  values (bid, rid, vno, p_yield, p_notes, p_copy_from) returning id into vid;

  if p_copy_from is not null then
    if not exists (select 1 from public.recipe_versions where id = p_copy_from and business_id = bid) then
      raise exception 'Source version not found';
    end if;
    insert into public.recipe_items (business_id, recipe_version_id, ingredient_id, quantity, unit, quantity_base)
    select bid, vid, ingredient_id, quantity, unit, quantity_base
      from public.recipe_items where recipe_version_id = p_copy_from;
  end if;
  perform private.audit(bid, 'recipe_version', vid, 'create', jsonb_build_object('version_no', vno, 'copy_from', p_copy_from));
  return vid;
end $$;

-- Activates a draft; archives the previous active version. Atomic.
create or replace function app.activate_recipe_version(p_version_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.recipe_versions;
begin
  select * into v from public.recipe_versions where id = p_version_id for update;
  if v.id is null then raise exception 'Version not found'; end if;
  perform private.assert_member(v.business_id, '{owner,admin}');
  if v.status <> 'draft' then raise exception 'Only drafts can be activated'; end if;
  if not exists (select 1 from public.recipe_items where recipe_version_id = v.id) then
    raise exception 'Recipe version has no ingredients';
  end if;
  update public.recipe_versions set status = 'archived'
   where recipe_id = v.recipe_id and status = 'active';
  -- draft -> active is allowed by the guard because old.status = 'draft'
  update public.recipe_versions set status = 'active', activated_at = now() where id = v.id;
  perform private.audit(v.business_id, 'recipe_version', v.id, 'activate', '{}');
end $$;

grant execute on function app.create_recipe_version(uuid, numeric, uuid, text) to authenticated;
grant execute on function app.activate_recipe_version(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Costing views (estimates at current reference costs).
-- Real costs are captured as snapshots at production time (0006).
-- -----------------------------------------------------------------------------
create view public.recipe_version_costs with (security_invoker = true) as
select rv.business_id, rv.id as recipe_version_id, r.product_id, rv.version_no, rv.status, rv.yield_qty,
       sum(ri.quantity_base * coalesce(i.reference_unit_cost, 0))           as batch_cost,
       sum(ri.quantity_base * coalesce(i.reference_unit_cost, 0)) / rv.yield_qty as unit_cost,
       bool_or(i.reference_unit_cost is null)                                 as has_missing_costs
from public.recipe_versions rv
join public.recipes r on r.id = rv.recipe_id
join public.recipe_items ri on ri.recipe_version_id = rv.id
join public.ingredients i on i.id = ri.ingredient_id
group by rv.business_id, rv.id, r.product_id, rv.version_no, rv.status, rv.yield_qty;

create view public.variant_costs with (security_invoker = true) as
select v.business_id, v.id as variant_id, v.product_id, v.name, v.units_per_variant, v.price,
       rc.unit_cost * v.units_per_variant                                     as product_cost,
       coalesce(pk.packaging_cost, 0)                                         as packaging_cost,
       rc.unit_cost * v.units_per_variant + coalesce(pk.packaging_cost, 0)    as total_cost,
       v.price - (rc.unit_cost * v.units_per_variant + coalesce(pk.packaging_cost, 0)) as contribution_margin
from public.product_variants v
left join public.recipes r on r.product_id = v.product_id
left join public.recipe_version_costs rc on rc.product_id = v.product_id and rc.status = 'active'
left join lateral (
  select sum(vp.quantity * coalesce(i.reference_unit_cost, 0)) as packaging_cost
  from public.variant_packaging vp join public.ingredients i on i.id = vp.ingredient_id
  where vp.variant_id = v.id) pk on true;

-- -----------------------------------------------------------------------------
-- RLS: recipes/versions created only via RPC; items editable by members (guard
-- trigger blocks edits on frozen versions).
-- -----------------------------------------------------------------------------
select private.install_tenant_policies('public.recipes', 'readonly');
select private.install_tenant_policies('public.recipe_versions', 'readonly');
select private.install_tenant_policies('public.recipe_items', 'crud');
create policy tenant_delete on public.recipe_items for delete to authenticated using (private.is_member(business_id));
grant delete on public.recipe_items to authenticated;
-- members may edit yield/notes of their drafts
create policy draft_update on public.recipe_versions for update to authenticated
  using (private.is_member(business_id) and status = 'draft')
  with check (private.is_member(business_id) and status = 'draft');
grant update (yield_qty, notes) on public.recipe_versions to authenticated;
grant select on public.recipe_version_costs, public.variant_costs to authenticated;
