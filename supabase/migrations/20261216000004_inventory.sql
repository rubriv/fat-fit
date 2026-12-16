-- =============================================================================
-- 0004 INGREDIENT INVENTORY: lots, append-only movements, FEFO consumption
-- =============================================================================
-- Stock is NEVER stored as an editable number. It is sum(quantity) of
-- inventory_movements (signed, in the ingredient base unit). Every positive
-- movement creates/feeds a lot; negative movements draw from lots FEFO
-- (first expired, first out). Movements are immutable; corrections are new
-- movements (reversals reference the original via reverses_movement_id, which
-- is UNIQUE, so a movement can be reversed at most once).
-- =============================================================================

create type public.inventory_movement_type as enum (
  'purchase_receipt',        -- + received purchase
  'production_consumption',  -- - ingredients used by a production batch
  'packaging_consumption',   -- - packaging used when an order is produced
  'adjustment_in',           -- + manual count correction
  'adjustment_out',          -- - manual count correction
  'waste',                   -- - spoiled/expired/damaged
  'return_to_supplier',      -- - authorized return
  'reversal',                -- +/- undoes a specific earlier movement
  'other_in', 'other_out'    -- justified misc movements
);

create type public.movement_source as enum (
  'purchase', 'production_batch', 'order', 'adjustment', 'order_cancellation', 'order_edit'
);

create table public.inventory_lots (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references public.businesses(id),
  ingredient_id     uuid not null,
  lot_code          text,
  received_at       timestamptz not null default now(),
  expires_on        date,
  unit_cost         numeric(16,6) not null default 0,   -- per base unit
  purchase_item_id  uuid,                               -- FK added in 0005
  created_at        timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, ingredient_id) references public.ingredients(business_id, id)
);
create index on public.inventory_lots (ingredient_id, expires_on nulls last, received_at);

create table public.inventory_movements (
  id                    uuid primary key default gen_random_uuid(),
  business_id           uuid not null references public.businesses(id),
  ingredient_id         uuid not null,
  lot_id                uuid,
  movement_type         public.inventory_movement_type not null,
  quantity              numeric(14,4) not null check (quantity <> 0), -- signed, base unit
  unit_cost             numeric(16,6) not null default 0,
  reason                text,
  source_type           public.movement_source not null,
  source_id             uuid,
  reverses_movement_id  uuid unique references public.inventory_movements(id),
  occurred_at           timestamptz not null default now(),
  created_by            uuid references auth.users(id) default auth.uid(),
  created_at            timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, ingredient_id) references public.ingredients(business_id, id),
  foreign key (business_id, lot_id) references public.inventory_lots(business_id, id),
  check (movement_type in ('adjustment_in','adjustment_out','waste','return_to_supplier','other_in','other_out')
         = false or length(trim(coalesce(reason, ''))) > 0),            -- manual moves need a reason
  check (movement_type <> 'reversal' or reverses_movement_id is not null)
);
create index on public.inventory_movements (business_id, ingredient_id, occurred_at desc);
create index on public.inventory_movements (lot_id);
create index on public.inventory_movements (source_type, source_id);

create trigger trg_inventory_movements_immutable before update or delete on public.inventory_movements
  for each row execute function private.forbid_mutation();
create trigger trg_inventory_lots_no_delete before delete on public.inventory_lots
  for each row execute function private.forbid_mutation();

-- Ingredient base unit cannot change once it has movements or recipe usage.
create or replace function private.ingredient_unit_lock()
returns trigger language plpgsql as $$
begin
  if new.base_unit is distinct from old.base_unit and (
     exists (select 1 from public.inventory_movements where ingredient_id = old.id) or
     exists (select 1 from public.recipe_items where ingredient_id = old.id)) then
    raise exception 'Base unit cannot change after the ingredient has been used' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trg_ingredient_unit_lock before update on public.ingredients
  for each row execute function private.ingredient_unit_lock();

-- -----------------------------------------------------------------------------
-- Stock views
-- -----------------------------------------------------------------------------
create view public.inventory_lot_stock with (security_invoker = true) as
select l.business_id, l.id as lot_id, l.ingredient_id, l.lot_code, l.received_at, l.expires_on, l.unit_cost,
       coalesce(sum(m.quantity), 0) as quantity
from public.inventory_lots l
left join public.inventory_movements m on m.lot_id = l.id
group by l.id;

create view public.ingredient_stock with (security_invoker = true) as
select i.business_id, i.id as ingredient_id, i.name, i.kind, i.base_unit, i.min_stock, i.is_active,
       coalesce(sum(m.quantity), 0) as quantity,
       coalesce(sum(m.quantity), 0) <= i.min_stock as is_low_stock
from public.ingredients i
left join public.inventory_movements m on m.ingredient_id = i.id
group by i.id;

create view public.expiring_lots with (security_invoker = true) as
select s.*, i.name as ingredient_name, (s.expires_on - current_date) as days_left
from public.inventory_lot_stock s join public.ingredients i on i.id = s.ingredient_id
where s.quantity > 0 and s.expires_on is not null;

-- -----------------------------------------------------------------------------
-- Internal: add stock (creates a lot)
-- -----------------------------------------------------------------------------
create or replace function private.add_stock(
  bid uuid, p_ingredient uuid, p_qty_base numeric, p_type public.inventory_movement_type,
  p_unit_cost numeric, p_source public.movement_source, p_source_id uuid,
  p_reason text default null, p_lot_code text default null, p_expires date default null,
  p_purchase_item uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare lid uuid;
begin
  if p_qty_base <= 0 then raise exception 'Quantity must be positive'; end if;
  insert into public.inventory_lots (business_id, ingredient_id, lot_code, expires_on, unit_cost, purchase_item_id)
  values (bid, p_ingredient, p_lot_code, p_expires, coalesce(p_unit_cost, 0), p_purchase_item)
  returning id into lid;
  insert into public.inventory_movements (business_id, ingredient_id, lot_id, movement_type, quantity, unit_cost, reason, source_type, source_id)
  values (bid, p_ingredient, lid, p_type, p_qty_base, coalesce(p_unit_cost, 0), p_reason, p_source, p_source_id);
  return lid;
end $$;

-- -----------------------------------------------------------------------------
-- Internal: consume stock FEFO. Returns total cost consumed.
-- Expired lots are skipped (they must be written off as waste explicitly).
-- Caller must already hold the transaction; rows are locked per ingredient.
-- -----------------------------------------------------------------------------
create or replace function private.consume_stock(
  bid uuid, p_ingredient uuid, p_qty_base numeric, p_type public.inventory_movement_type,
  p_source public.movement_source, p_source_id uuid, p_reason text default null,
  p_allow_negative boolean default false, p_lot uuid default null)
returns numeric language plpgsql security definer set search_path = '' as $$
declare
  remaining numeric := p_qty_base;
  total_cost numeric := 0;
  lot record;
  take numeric;
  ing public.ingredients;
  biz public.businesses;
  available numeric;
begin
  if p_qty_base <= 0 then raise exception 'Quantity must be positive'; end if;
  -- serialize all stock operations on this ingredient
  select * into ing from public.ingredients where id = p_ingredient and business_id = bid for update;
  if ing.id is null then raise exception 'Ingredient not found'; end if;

  for lot in
    select l.id, l.unit_cost, sum(m.quantity) as qty
    from public.inventory_lots l join public.inventory_movements m on m.lot_id = l.id
    where l.ingredient_id = p_ingredient
      and (p_lot is null or l.id = p_lot)
      and (l.expires_on is null or l.expires_on >= current_date or p_lot is not null)
    group by l.id, l.unit_cost, l.expires_on, l.received_at
    having sum(m.quantity) > 0
    order by l.expires_on nulls last, l.received_at, l.id
  loop
    exit when remaining <= 0;
    take := least(remaining, lot.qty);
    insert into public.inventory_movements (business_id, ingredient_id, lot_id, movement_type, quantity, unit_cost, reason, source_type, source_id)
    values (bid, p_ingredient, lot.id, p_type, -take, lot.unit_cost, p_reason, p_source, p_source_id);
    total_cost := total_cost + take * lot.unit_cost;
    remaining := remaining - take;
  end loop;

  if remaining > 0 then
    select * into biz from public.businesses where id = bid;
    if not (p_allow_negative and biz.allow_negative_stock) then
      available := p_qty_base - remaining;
      raise exception 'Insufficient stock for "%": need % %, available %', ing.name, p_qty_base, ing.base_unit, available
        using errcode = 'P0001', hint = 'INSUFFICIENT_STOCK';
    end if;
    insert into public.inventory_movements (business_id, ingredient_id, lot_id, movement_type, quantity, unit_cost, reason, source_type, source_id)
    values (bid, p_ingredient, null, p_type, -remaining, coalesce(ing.reference_unit_cost, 0),
            coalesce(p_reason, '') || ' [negative stock authorized]', p_source, p_source_id);
    total_cost := total_cost + remaining * coalesce(ing.reference_unit_cost, 0);
  end if;
  return total_cost;
end $$;

-- Reverses every not-yet-reversed movement of a source. Returns count.
create or replace function private.reverse_movements(
  bid uuid, p_source public.movement_source, p_source_id uuid, p_new_source public.movement_source, p_reason text,
  p_types public.inventory_movement_type[] default null)
returns int language plpgsql security definer set search_path = '' as $$
declare m record; n int := 0;
begin
  for m in
    select mv.* from public.inventory_movements mv
    where mv.business_id = bid and mv.source_type = p_source and mv.source_id = p_source_id
      and mv.movement_type <> 'reversal'
      and (p_types is null or mv.movement_type = any(p_types))
      and not exists (select 1 from public.inventory_movements r where r.reverses_movement_id = mv.id)
    order by mv.created_at
    for update
  loop
    insert into public.inventory_movements (business_id, ingredient_id, lot_id, movement_type, quantity, unit_cost,
                                            reason, source_type, source_id, reverses_movement_id)
    values (bid, m.ingredient_id, m.lot_id, 'reversal', -m.quantity, m.unit_cost, p_reason, p_new_source, p_source_id, m.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- -----------------------------------------------------------------------------
-- RPC: manual adjustment / waste / return / other (reason mandatory)
-- p_qty is positive; direction comes from the type.
-- -----------------------------------------------------------------------------
create or replace function app.record_inventory_adjustment(
  p_ingredient uuid, p_type public.inventory_movement_type, p_qty numeric, p_unit public.unit,
  p_reason text, p_lot uuid default null, p_expires date default null, p_unit_cost numeric default null,
  p_allow_negative boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare ing public.ingredients; qb numeric; ref uuid := gen_random_uuid();
begin
  select * into ing from public.ingredients where id = p_ingredient;
  if ing.id is null then raise exception 'Ingredient not found'; end if;
  perform private.assert_member(ing.business_id);
  if length(trim(coalesce(p_reason, ''))) = 0 then raise exception 'A reason is required'; end if;
  if p_qty is null or p_qty <= 0 then raise exception 'Quantity must be positive'; end if;
  qb := public.convert_qty(p_qty, p_unit, ing.base_unit);

  if p_type in ('adjustment_in', 'other_in') then
    perform private.add_stock(ing.business_id, ing.id, qb, p_type, coalesce(p_unit_cost, ing.reference_unit_cost),
                              'adjustment', ref, p_reason, null, p_expires);
  elsif p_type in ('adjustment_out', 'waste', 'return_to_supplier', 'other_out') then
    if p_allow_negative then perform private.assert_member(ing.business_id, '{owner,admin}'); end if;
    perform private.consume_stock(ing.business_id, ing.id, qb, p_type, 'adjustment', ref, p_reason, p_allow_negative, p_lot);
  else
    raise exception 'Movement type % cannot be recorded manually', p_type;
  end if;
  perform private.audit(ing.business_id, 'inventory_adjustment', ref, p_type::text,
    jsonb_build_object('ingredient_id', ing.id, 'qty_base', qb, 'reason', p_reason, 'allow_negative', p_allow_negative));
  return ref;
end $$;
grant execute on function app.record_inventory_adjustment(uuid, public.inventory_movement_type, numeric, public.unit, text, uuid, date, numeric, boolean) to authenticated;

-- RLS: read-only for clients; all writes through the functions above.
select private.install_tenant_policies('public.inventory_lots', 'readonly');
select private.install_tenant_policies('public.inventory_movements', 'readonly');
grant select on public.inventory_lot_stock, public.ingredient_stock, public.expiring_lots to authenticated;
