-- =============================================================================
-- 0006 PRODUCTION, FINISHED GOODS, ORDERS
-- =============================================================================
-- Two inventories, never mixed:
--   * ingredient inventory  -> inventory_movements (0004), base units (g, ml, pcs)
--   * finished-goods stock  -> finished_goods_movements, product units (cookies)
--
-- Production batches always consume ingredients exactly once:
--   mode 'advance' : batch output goes INTO finished-goods stock
--   mode 'order'   : batch made for one order; output goes straight to the order
--                    (never enters finished-goods stock)
-- An order that is fulfilled from finished-goods stock consumes NO ingredients;
-- it only creates finished-goods 'order_out' movements. That is what prevents
-- double consumption.
-- =============================================================================

create type public.production_mode as enum ('advance', 'order');
create type public.production_status as enum ('completed', 'voided');
create type public.fg_movement_type as enum (
  'production_in', 'order_out', 'order_return', 'adjustment_in', 'adjustment_out', 'waste', 'reversal');
create type public.order_status as enum ('pending', 'produced', 'delivered', 'cancelled');

-- client = a call coming straight from PostgREST (not from a SECURITY DEFINER fn)
create or replace function private.is_client()
returns boolean language sql stable as $$ select current_user in ('authenticated', 'anon') $$;

-- -----------------------------------------------------------------------------
-- Production batches
-- -----------------------------------------------------------------------------
create table public.production_batches (
  id                 uuid primary key default gen_random_uuid(),
  business_id        uuid not null references public.businesses(id),
  batch_number       bigint not null,
  product_id         uuid not null,
  recipe_version_id  uuid not null,
  mode               public.production_mode not null,
  order_id           uuid,
  status             public.production_status not null default 'completed',
  planned_qty        numeric(14,4) not null check (planned_qty > 0),   -- product units the ingredients were scaled for
  produced_qty       numeric(14,4) not null check (produced_qty >= 0), -- product units actually obtained
  waste_qty          numeric(14,4) generated always as (greatest(planned_qty - produced_qty, 0)) stored,
  ingredient_cost    numeric(14,2) not null default 0,
  unit_cost          numeric(16,6) not null default 0,                 -- ingredient_cost / produced_qty
  recipe_snapshot    jsonb not null,                                   -- yield + items + costs at the time
  notes              text,
  produced_at        timestamptz not null default now(),
  created_by         uuid references auth.users(id) default auth.uid(),
  voided_at          timestamptz,
  void_reason        text,
  unique (business_id, id),
  unique (business_id, batch_number),
  foreign key (business_id, product_id) references public.products(business_id, id),
  foreign key (business_id, recipe_version_id) references public.recipe_versions(business_id, id),
  check ((mode = 'order') = (order_id is not null))
);
create index on public.production_batches (business_id, produced_at desc);

-- -----------------------------------------------------------------------------
-- Finished goods (product units). Lots = advance production batches (FIFO).
-- -----------------------------------------------------------------------------
create table public.finished_goods_movements (
  id                    uuid primary key default gen_random_uuid(),
  business_id           uuid not null references public.businesses(id),
  product_id            uuid not null,
  batch_id              uuid,
  movement_type         public.fg_movement_type not null,
  quantity              numeric(14,4) not null check (quantity <> 0),
  unit_cost             numeric(16,6) not null default 0,
  order_id              uuid,
  reason                text,
  reverses_movement_id  uuid unique references public.finished_goods_movements(id),
  occurred_at           timestamptz not null default now(),
  created_by            uuid references auth.users(id) default auth.uid(),
  unique (business_id, id),
  foreign key (business_id, product_id) references public.products(business_id, id),
  foreign key (business_id, batch_id) references public.production_batches(business_id, id)
);
create index on public.finished_goods_movements (product_id, batch_id);
create index on public.finished_goods_movements (order_id);
create trigger trg_fg_immutable before update or delete on public.finished_goods_movements
  for each row execute function private.forbid_mutation();

create view public.finished_goods_stock with (security_invoker = true) as
select p.business_id, p.id as product_id, p.name, coalesce(sum(m.quantity), 0) as quantity
from public.products p left join public.finished_goods_movements m on m.product_id = p.id
group by p.id;

-- -----------------------------------------------------------------------------
-- Orders
-- -----------------------------------------------------------------------------
create table public.orders (
  id                        uuid primary key default gen_random_uuid(),
  business_id               uuid not null references public.businesses(id),
  order_number              bigint not null,
  customer_id               uuid,
  status                    public.order_status not null default 'pending',
  delivery_at               timestamptz,
  discount                  numeric(14,2) not null default 0 check (discount >= 0),
  notes                     text,
  produced_at               timestamptz,
  delivered_at              timestamptz,
  cancelled_at              timestamptz,
  cancel_reason             text,
  cancel_returned_ingredients     boolean,   -- user's answer when cancelling a produced order
  cancel_returned_finished_goods  boolean,
  created_by                uuid references auth.users(id) default auth.uid(),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, order_number),
  foreign key (business_id, customer_id) references public.customers(business_id, id)
);
create index on public.orders (business_id, status, delivery_at);

alter table public.production_batches
  add foreign key (business_id, order_id) references public.orders(business_id, id);
alter table public.finished_goods_movements
  add foreign key (business_id, order_id) references public.orders(business_id, id);

create table public.order_items (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references public.businesses(id),
  order_id            uuid not null,
  variant_id          uuid not null,
  product_id          uuid not null,                 -- copied from variant by trigger
  units_per_variant   numeric(14,4) not null,        -- snapshot from variant by trigger
  quantity            numeric(14,4) not null check (quantity > 0),
  unit_price          numeric(14,2) not null check (unit_price >= 0),
  discount            numeric(14,2) not null default 0 check (discount >= 0),
  line_total          numeric(14,2) generated always as (round(quantity * unit_price - discount, 2)) stored,
  product_units       numeric(14,4) generated always as (quantity * units_per_variant) stored,
  -- cost snapshot, filled when the order is produced
  unit_cost_snapshot  numeric(16,6),
  cost_snapshot       numeric(14,2),
  unique (business_id, id),
  foreign key (business_id, order_id) references public.orders(business_id, id),
  foreign key (business_id, variant_id) references public.product_variants(business_id, id),
  check (quantity * unit_price - discount >= 0)
);

-- How each product of a produced order was fulfilled (audit + reversal source).
create table public.order_fulfillments (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references public.businesses(id),
  order_id         uuid not null,
  product_id       uuid not null,
  from_stock_qty   numeric(14,4) not null default 0,
  produced_qty     numeric(14,4) not null default 0,
  batch_id         uuid,
  cost             numeric(14,2) not null default 0,
  created_at       timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, order_id) references public.orders(business_id, id),
  foreign key (business_id, batch_id) references public.production_batches(business_id, id)
);
create trigger trg_fulfillments_immutable before update or delete on public.order_fulfillments
  for each row execute function private.forbid_mutation();

create view public.order_totals with (security_invoker = true) as
select o.business_id, o.id as order_id,
       coalesce(sum(i.line_total), 0) as subtotal,
       o.discount,
       coalesce(sum(i.line_total), 0) - o.discount as total,
       coalesce(sum(i.cost_snapshot), 0) as cost
from public.orders o left join public.order_items i on i.order_id = o.id
group by o.id;

-- Order number + guards ---------------------------------------------------------
create or replace function private.order_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.order_number := private.next_counter(new.business_id, 'order');
  new.status := 'pending';
  return new;
end $$;
create trigger trg_orders_number before insert on public.orders
  for each row execute function private.order_before_insert();
create trigger trg_orders_touch before update on public.orders
  for each row execute function private.touch_updated_at();

create or replace function private.order_item_guard()
returns trigger language plpgsql as $$
declare st public.order_status; v public.product_variants;
begin
  select status into st from public.orders where id = coalesce(new.order_id, old.order_id);
  if private.is_client() and st <> 'pending' then
    raise exception 'Order is %; use the order edit flow', st using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if tg_op = 'INSERT' or new.variant_id is distinct from old.variant_id then
    select * into v from public.product_variants where id = new.variant_id;
    new.product_id := v.product_id;
    new.units_per_variant := v.units_per_variant;
  elsif private.is_client() then
    new.product_id := old.product_id;
    new.units_per_variant := old.units_per_variant;
  end if;
  if private.is_client() then
    new.unit_cost_snapshot := null; new.cost_snapshot := null;
  end if;
  return new;
end $$;
create trigger trg_order_items_guard before insert or update or delete on public.order_items
  for each row execute function private.order_item_guard();

-- -----------------------------------------------------------------------------
-- Internal: run a production batch (consumes ingredients exactly once)
-- -----------------------------------------------------------------------------
create or replace function private.run_batch(
  bid uuid, p_product uuid, p_planned numeric, p_produced numeric, p_mode public.production_mode,
  p_order uuid, p_notes text, p_allow_negative boolean)
returns public.production_batches language plpgsql security definer set search_path = '' as $$
declare
  rv public.recipe_versions; b public.production_batches; it record;
  need numeric; cost numeric; total numeric := 0; items jsonb := '[]'::jsonb;
begin
  select v.* into rv from public.recipe_versions v join public.recipes r on r.id = v.recipe_id
   where r.product_id = p_product and v.status = 'active';
  if rv.id is null then raise exception 'Product has no active recipe' using hint = 'NO_ACTIVE_RECIPE'; end if;

  insert into public.production_batches (business_id, batch_number, product_id, recipe_version_id, mode, order_id,
                                         planned_qty, produced_qty, recipe_snapshot, notes)
  values (bid, private.next_counter(bid, 'production_batch'), p_product, rv.id, p_mode, p_order,
          p_planned, p_produced, '{}'::jsonb, p_notes)
  returning * into b;

  -- lock ingredients in a stable order to avoid deadlocks between concurrent batches
  for it in
    select ri.ingredient_id, ri.quantity_base, i.name, i.base_unit
    from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_version_id = rv.id order by ri.ingredient_id
  loop
    need := round(it.quantity_base * p_planned / rv.yield_qty, 4);
    cost := private.consume_stock(bid, it.ingredient_id, need, 'production_consumption',
                                  'production_batch', b.id, null, p_allow_negative);
    total := total + cost;
    items := items || jsonb_build_object('ingredient_id', it.ingredient_id, 'name', it.name, 'unit', it.base_unit,
                                         'per_yield', it.quantity_base, 'consumed', need, 'cost', round(cost, 4));
  end loop;

  update public.production_batches
     set ingredient_cost = round(total, 2),
         unit_cost = case when p_produced > 0 then total / p_produced else 0 end,
         recipe_snapshot = jsonb_build_object('recipe_version_id', rv.id, 'version_no', rv.version_no,
                                              'yield_qty', rv.yield_qty, 'items', items)
   where id = b.id returning * into b;
  return b;
end $$;

-- Internal: take finished goods FIFO for an order. Returns (qty taken, cost).
create or replace function private.take_finished_goods(bid uuid, p_product uuid, p_qty numeric, p_order uuid,
  out taken numeric, out cost numeric)
language plpgsql security definer set search_path = '' as $$
declare lot record; t numeric;
begin
  taken := 0; cost := 0;
  perform 1 from public.products where id = p_product for update;   -- serialize per product
  for lot in
    select m.batch_id, b.unit_cost, sum(m.quantity) as qty
    from public.finished_goods_movements m join public.production_batches b on b.id = m.batch_id
    where m.product_id = p_product
    group by m.batch_id, b.unit_cost, b.produced_at
    having sum(m.quantity) > 0
    order by b.produced_at, m.batch_id
  loop
    exit when taken >= p_qty;
    t := least(p_qty - taken, lot.qty);
    insert into public.finished_goods_movements (business_id, product_id, batch_id, movement_type, quantity, unit_cost, order_id)
    values (bid, p_product, lot.batch_id, 'order_out', -t, lot.unit_cost, p_order);
    taken := taken + t; cost := cost + t * lot.unit_cost;
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- RPC: advance production
-- -----------------------------------------------------------------------------
create or replace function app.produce_batch(p_product uuid, p_planned_qty numeric, p_produced_qty numeric default null,
  p_notes text default null, p_allow_negative boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare bid uuid; b public.production_batches;
begin
  select business_id into bid from public.products where id = p_product;
  if bid is null then raise exception 'Product not found'; end if;
  perform private.assert_member(bid);
  if p_allow_negative then perform private.assert_member(bid, '{owner,admin}'); end if;
  b := private.run_batch(bid, p_product, p_planned_qty, coalesce(p_produced_qty, p_planned_qty), 'advance', null, p_notes, p_allow_negative);
  if b.produced_qty > 0 then
    insert into public.finished_goods_movements (business_id, product_id, batch_id, movement_type, quantity, unit_cost)
    values (bid, p_product, b.id, 'production_in', b.produced_qty, b.unit_cost);
  end if;
  perform private.audit(bid, 'production_batch', b.id, 'produce', jsonb_build_object('mode', 'advance', 'qty', b.produced_qty));
  return b.id;
end $$;

-- -----------------------------------------------------------------------------
-- RPC: PENDING -> PRODUCED. Atomic and idempotent.
--   For each product: use finished-goods stock first (if p_use_stock), then
--   produce the remainder in an order-mode batch. Then consume packaging per
--   variant. Then write cost snapshots on the items.
-- -----------------------------------------------------------------------------
create or replace function app.produce_order(p_order uuid, p_use_stock boolean default true, p_allow_negative boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  o public.orders; pr record; it record; pk record;
  fg_taken numeric; fg_cost numeric; b public.production_batches; remaining numeric; unit_cost numeric;
  pack_cost numeric; prod_cost jsonb := '{}'::jsonb;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then raise exception 'Order not found'; end if;
  perform private.assert_member(o.business_id);
  if o.status in ('produced', 'delivered') then return; end if;          -- idempotent
  if o.status = 'cancelled' then raise exception 'Order is cancelled'; end if;
  if p_allow_negative then perform private.assert_member(o.business_id, '{owner,admin}'); end if;
  if not exists (select 1 from public.order_items where order_id = o.id) then raise exception 'Order has no items'; end if;

  for pr in
    select product_id, sum(product_units) as units from public.order_items where order_id = o.id
    group by product_id order by product_id
  loop
    fg_taken := 0; fg_cost := 0; remaining := pr.units; b := null;
    if p_use_stock then
      select taken, cost into fg_taken, fg_cost from private.take_finished_goods(o.business_id, pr.product_id, pr.units, o.id);
      remaining := pr.units - fg_taken;
    end if;
    if remaining > 0 then
      b := private.run_batch(o.business_id, pr.product_id, remaining, remaining, 'order', o.id, null, p_allow_negative);
    end if;
    insert into public.order_fulfillments (business_id, order_id, product_id, from_stock_qty, produced_qty, batch_id, cost)
    values (o.business_id, o.id, pr.product_id, fg_taken, greatest(remaining, 0), b.id,
            round(fg_cost + coalesce(b.ingredient_cost, 0), 2));
    unit_cost := (fg_cost + coalesce(b.ingredient_cost, 0)) / pr.units;
    prod_cost := prod_cost || jsonb_build_object(pr.product_id::text, unit_cost);
  end loop;

  for it in select * from public.order_items where order_id = o.id order by id loop
    pack_cost := 0;
    for pk in select ingredient_id, quantity from public.variant_packaging where variant_id = it.variant_id order by ingredient_id loop
      pack_cost := pack_cost + private.consume_stock(o.business_id, pk.ingredient_id, pk.quantity * it.quantity,
                     'packaging_consumption', 'order', o.id, null, p_allow_negative);
    end loop;
    update public.order_items
       set unit_cost_snapshot = ((prod_cost->>it.product_id::text)::numeric * it.units_per_variant) + pack_cost / it.quantity,
           cost_snapshot = round((prod_cost->>it.product_id::text)::numeric * it.product_units + pack_cost, 2)
     where id = it.id;
  end loop;

  update public.orders set status = 'produced', produced_at = now() where id = o.id;
  perform private.audit(o.business_id, 'order', o.id, 'produce', jsonb_build_object('use_stock', p_use_stock));
end $$;

-- RPC: PRODUCED -> DELIVERED (does not touch payments)
create or replace function app.deliver_order(p_order uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then raise exception 'Order not found'; end if;
  perform private.assert_member(o.business_id);
  if o.status = 'delivered' then return; end if;
  if o.status <> 'produced' then raise exception 'Only produced orders can be delivered (status: %)', o.status; end if;
  update public.orders set status = 'delivered', delivered_at = now() where id = o.id;
  perform private.audit(o.business_id, 'order', o.id, 'deliver', '{}');
end $$;

-- -----------------------------------------------------------------------------
-- RPC: cancel.
--   pending  -> cancelled, no inventory effect.
--   produced -> caller MUST answer p_return_ingredients (true/false). If true,
--               every ingredient + packaging movement made for this order is
--               reversed (once; reverses_movement_id is unique). Units taken
--               from advance stock are NOT turned back into ingredients; the
--               caller decides p_return_finished_goods for those.
--   delivered -> not cancellable (returns are a future feature).
-- -----------------------------------------------------------------------------
create or replace function app.cancel_order(p_order uuid, p_reason text,
  p_return_ingredients boolean default null, p_return_finished_goods boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders; f record; m record; from_stock numeric;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then raise exception 'Order not found'; end if;
  perform private.assert_member(o.business_id);
  if o.status = 'cancelled' then return; end if;                    -- idempotent
  if o.status = 'delivered' then raise exception 'Delivered orders cannot be cancelled'; end if;

  if o.status = 'produced' then
    select coalesce(sum(from_stock_qty), 0) into from_stock from public.order_fulfillments where order_id = o.id;
    if p_return_ingredients is null and (
         exists (select 1 from public.order_fulfillments where order_id = o.id and batch_id is not null)
      or exists (select 1 from public.inventory_movements where source_type = 'order' and source_id = o.id)) then
      raise exception 'Order was produced: decide whether to return ingredients' using hint = 'DECISION_REQUIRED_INGREDIENTS';
    end if;
    if from_stock > 0 and p_return_finished_goods is null then
      raise exception 'Order used finished stock: decide whether to return it' using hint = 'DECISION_REQUIRED_FINISHED_GOODS';
    end if;

    if p_return_ingredients then
      for f in select batch_id from public.order_fulfillments where order_id = o.id and batch_id is not null loop
        perform private.reverse_movements(o.business_id, 'production_batch', f.batch_id, 'order_cancellation',
                                          'Order #' || o.order_number || ' cancelled');
        update public.production_batches set status = 'voided', voided_at = now(), void_reason = 'order cancelled'
         where id = f.batch_id;
      end loop;
      perform private.reverse_movements(o.business_id, 'order', o.id, 'order_cancellation',
                                        'Order #' || o.order_number || ' cancelled', '{packaging_consumption}');
    end if;

    if p_return_finished_goods then
      for m in select * from public.finished_goods_movements
               where order_id = o.id and movement_type = 'order_out'
                 and not exists (select 1 from public.finished_goods_movements r where r.reverses_movement_id = finished_goods_movements.id)
      loop
        insert into public.finished_goods_movements (business_id, product_id, batch_id, movement_type, quantity, unit_cost,
                                                     order_id, reason, reverses_movement_id)
        values (o.business_id, m.product_id, m.batch_id, 'order_return', -m.quantity, m.unit_cost, o.id,
                'Order #' || o.order_number || ' cancelled', m.id);
      end loop;
    end if;
  end if;

  update public.orders set status = 'cancelled', cancelled_at = now(), cancel_reason = p_reason,
         cancel_returned_ingredients = case when o.status = 'produced' then coalesce(p_return_ingredients, false) end,
         cancel_returned_finished_goods = case when o.status = 'produced' then coalesce(p_return_finished_goods, false) end
   where id = o.id;
  perform private.audit(o.business_id, 'order', o.id, 'cancel',
    jsonb_build_object('from_status', o.status, 'reason', p_reason,
                       'return_ingredients', p_return_ingredients, 'return_finished_goods', p_return_finished_goods));
end $$;

grant execute on function app.produce_batch(uuid, numeric, numeric, text, boolean),
                          app.produce_order(uuid, boolean, boolean),
                          app.deliver_order(uuid),
                          app.cancel_order(uuid, text, boolean, boolean) to authenticated;

-- Production preview: requirements vs available stock (for the confirm dialog).
create or replace function app.preview_production(p_product uuid, p_qty numeric)
returns table (ingredient_id uuid, name text, unit public.unit, required numeric, available numeric, shortage numeric)
language sql stable security invoker set search_path = '' as $$
  select i.id, i.name, i.base_unit,
         round(ri.quantity_base * p_qty / rv.yield_qty, 4),
         s.quantity,
         greatest(round(ri.quantity_base * p_qty / rv.yield_qty, 4) - s.quantity, 0)
  from public.recipes r
  join public.recipe_versions rv on rv.recipe_id = r.id and rv.status = 'active'
  join public.recipe_items ri on ri.recipe_version_id = rv.id
  join public.ingredients i on i.id = ri.ingredient_id
  join public.ingredient_stock s on s.ingredient_id = i.id
  where r.product_id = p_product
$$;
grant execute on function app.preview_production(uuid, numeric) to authenticated;

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
select private.install_tenant_policies('public.production_batches', 'readonly');
select private.install_tenant_policies('public.finished_goods_movements', 'readonly');
select private.install_tenant_policies('public.order_fulfillments', 'readonly');
select private.install_tenant_policies('public.orders', 'crud');
select private.install_tenant_policies('public.order_items', 'crud');
create policy tenant_delete on public.order_items for delete to authenticated using (private.is_member(business_id));
grant delete on public.order_items to authenticated;

-- status and lifecycle columns only change through RPCs
revoke insert, update on public.orders from authenticated;
grant insert (business_id, customer_id, delivery_at, discount, notes) on public.orders to authenticated;
grant update (customer_id, delivery_at, discount, notes) on public.orders to authenticated;
revoke insert, update on public.order_items from authenticated;
grant insert (business_id, order_id, variant_id, quantity, unit_price, discount) on public.order_items to authenticated;
grant update (variant_id, quantity, unit_price, discount) on public.order_items to authenticated;
grant select on public.finished_goods_stock, public.order_totals to authenticated;
