-- =============================================================================
-- 0005 PURCHASES: header + items; receiving is atomic and idempotent
-- =============================================================================
create type public.purchase_status as enum ('pending', 'received', 'cancelled');

create table public.purchases (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  supplier_id   uuid not null,
  purchase_date date not null default current_date,
  reference     text,                                  -- invoice / ticket number
  status        public.purchase_status not null default 'pending',
  discount      numeric(14,2) not null default 0 check (discount >= 0),  -- header-level
  notes         text,
  received_at   timestamptz,
  received_by   uuid references auth.users(id),
  cancelled_at  timestamptz,
  cancel_reason text,
  created_by    uuid references auth.users(id) default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, supplier_id) references public.suppliers(business_id, id)
);
create index on public.purchases (business_id, purchase_date desc);

create table public.purchase_items (
  id                      uuid primary key default gen_random_uuid(),
  business_id             uuid not null references public.businesses(id),
  purchase_id             uuid not null,
  ingredient_id           uuid not null,
  supplier_ingredient_id  uuid,                                   -- presentation used (optional)
  presentation            text,
  package_qty             numeric(14,4) not null check (package_qty > 0),   -- e.g. 1
  purchase_unit           public.unit not null,                              -- e.g. kg
  packages                numeric(14,4) not null check (packages > 0),      -- e.g. 3 bags
  package_price           numeric(14,2) not null check (package_price >= 0),
  discount                numeric(14,2) not null default 0 check (discount >= 0),
  tax_rate                numeric(6,4) not null default 0 check (tax_rate >= 0 and tax_rate < 1), -- 0.16 = IVA
  lot_code                text,
  expires_on              date,
  subtotal  numeric(14,2) generated always as (round(packages * package_price - discount, 2)) stored,
  tax       numeric(14,2) generated always as (round((packages * package_price - discount) * tax_rate, 2)) stored,
  total     numeric(14,2) generated always as (round((packages * package_price - discount) * (1 + tax_rate), 2)) stored,
  unique (business_id, id),
  foreign key (business_id, purchase_id) references public.purchases(business_id, id),
  foreign key (business_id, ingredient_id) references public.ingredients(business_id, id),
  foreign key (business_id, supplier_ingredient_id) references public.supplier_ingredients(business_id, id),
  check (packages * package_price - discount >= 0)
);

alter table public.inventory_lots
  add foreign key (business_id, purchase_item_id) references public.purchase_items(business_id, id);
alter table public.supplier_prices
  add foreign key (business_id, purchase_id) references public.purchases(business_id, id);

create view public.purchase_totals with (security_invoker = true) as
select p.business_id, p.id as purchase_id,
       coalesce(sum(i.subtotal), 0) as items_subtotal,
       p.discount,
       coalesce(sum(i.tax), 0) as tax,
       coalesce(sum(i.total), 0) - p.discount as total
from public.purchases p left join public.purchase_items i on i.purchase_id = p.id
group by p.id;

-- Items can only change while the purchase is pending.
create or replace function private.purchase_item_guard()
returns trigger language plpgsql as $$
declare st public.purchase_status; bu public.unit;
begin
  select status into st from public.purchases where id = coalesce(new.purchase_id, old.purchase_id);
  if st <> 'pending' then raise exception 'Purchase is % and cannot be edited', st using errcode = '42501'; end if;
  if tg_op = 'DELETE' then return old; end if;
  select base_unit into bu from public.ingredients where id = new.ingredient_id;
  perform public.convert_qty(1, new.purchase_unit, bu);   -- raises if incompatible
  return new;
end $$;
create trigger trg_purchase_items_guard before insert or update or delete on public.purchase_items
  for each row execute function private.purchase_item_guard();

create or replace function private.purchase_header_guard()
returns trigger language plpgsql as $$
begin
  if old.status <> 'pending' then
    raise exception 'Purchase is % and cannot be edited', old.status using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trg_purchases_guard before update on public.purchases
  for each row execute function private.purchase_header_guard();
create trigger trg_purchases_touch before update on public.purchases
  for each row execute function private.touch_updated_at();

-- -----------------------------------------------------------------------------
-- RPC: receive a purchase.
--  1. lot + purchase_receipt movement per item
--  2. append supplier_prices history
--  3. update ingredient reference cost (cost per base unit of this purchase)
--  Idempotent: a received purchase returns without doing anything.
-- Header discount is prorated across items by subtotal.
-- -----------------------------------------------------------------------------
create or replace function app.receive_purchase(p_purchase_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.purchases; biz public.businesses; it record;
  items_sub numeric; qty_base numeric; line_cost numeric; unit_cost numeric; bu public.unit;
begin
  select * into p from public.purchases where id = p_purchase_id for update;
  if p.id is null then raise exception 'Purchase not found'; end if;
  perform private.assert_member(p.business_id);
  if p.status = 'received' then return; end if;            -- idempotent
  if p.status <> 'pending' then raise exception 'Purchase is %', p.status; end if;
  select * into biz from public.businesses where id = p.business_id;

  select coalesce(sum(subtotal), 0) into items_sub from public.purchase_items where purchase_id = p.id;
  if items_sub = 0 and not exists (select 1 from public.purchase_items where purchase_id = p.id) then
    raise exception 'Purchase has no items';
  end if;

  for it in select * from public.purchase_items where purchase_id = p.id order by id loop
    select base_unit into bu from public.ingredients where id = it.ingredient_id;
    qty_base  := public.convert_qty(it.packages * it.package_qty, it.purchase_unit, bu);
    line_cost := it.subtotal - case when items_sub > 0 then p.discount * it.subtotal / items_sub else 0 end
               + case when biz.purchase_tax_is_cost then it.tax else 0 end;
    unit_cost := line_cost / qty_base;

    perform private.add_stock(p.business_id, it.ingredient_id, qty_base, 'purchase_receipt', unit_cost,
                              'purchase', p.id, null, it.lot_code, it.expires_on, it.id);

    if it.supplier_ingredient_id is not null then
      insert into public.supplier_prices (business_id, supplier_ingredient_id, package_price, base_unit_cost, source, purchase_id)
      values (p.business_id, it.supplier_ingredient_id, it.package_price, 0, 'purchase', p.id);
    end if;

    update public.ingredients
       set reference_unit_cost = unit_cost, reference_cost_updated_at = now()
     where id = it.ingredient_id;
  end loop;

  update public.purchases set status = 'received', received_at = now(), received_by = auth.uid() where id = p.id;
  perform private.audit(p.business_id, 'purchase', p.id, 'receive', '{}');
end $$;

create or replace function app.cancel_purchase(p_purchase_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare p public.purchases;
begin
  select * into p from public.purchases where id = p_purchase_id for update;
  if p.id is null then raise exception 'Purchase not found'; end if;
  perform private.assert_member(p.business_id);
  if p.status = 'cancelled' then return; end if;
  if p.status = 'received' then
    raise exception 'Received purchases cannot be cancelled; record a return_to_supplier movement instead';
  end if;
  update public.purchases set status = 'cancelled', cancelled_at = now(), cancel_reason = p_reason where id = p.id;
  perform private.audit(p.business_id, 'purchase', p.id, 'cancel', jsonb_build_object('reason', p_reason));
end $$;

grant execute on function app.receive_purchase(uuid), app.cancel_purchase(uuid, text) to authenticated;

select private.install_tenant_policies('public.purchases', 'crud');
select private.install_tenant_policies('public.purchase_items', 'crud');
create policy tenant_delete on public.purchase_items for delete to authenticated using (private.is_member(business_id));
grant delete on public.purchase_items to authenticated;
-- clients must not set/flip status directly
revoke insert, update on public.purchases from authenticated;
grant insert (business_id, supplier_id, purchase_date, reference, discount, notes) on public.purchases to authenticated;
grant update (supplier_id, purchase_date, reference, discount, notes) on public.purchases to authenticated;
grant select on public.purchase_totals to authenticated;
