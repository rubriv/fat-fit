-- Integrity + tenant-isolation tests for the Phase 1 schema.
-- Run: psql -v ON_ERROR_STOP=1 -f integrity.sql (after _supabase_stub.sql + migrations)
\set QUIET on
create schema if not exists t;
create or replace function t.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', msg; end if; raise notice 'ok - %', msg; end $$;
-- expects the statement to fail; optional hint/message match
create or replace function t.fails(stmt text, msg text, expect text default null) returns void language plpgsql as $$
declare e text; h text;
begin
  begin execute stmt;
  exception when others then
    get stacked diagnostics e = message_text, h = pg_exception_hint;
    if expect is not null and coalesce(e,'') || ' ' || coalesce(h,'') not ilike '%' || expect || '%' then
      raise exception 'FAIL: % (wrong error: % / %)', msg, e, h;
    end if;
    raise notice 'ok - % (rejected: %)', msg, e; return;
  end;
  raise exception 'FAIL: % (statement succeeded)', msg;
end $$;
grant usage on schema t to authenticated;
grant execute on all functions in schema t to authenticated;

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@test'), ('bbbbbbbb-0000-0000-0000-000000000001', 'b@test');

set role authenticated;
set request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';
select app.create_business('Bakery B') as bid_b \gset
insert into products (business_id, name) values (:'bid_b', 'B cookie') returning id as prod_b \gset
insert into product_variants (business_id, product_id, name, units_per_variant, price) values (:'bid_b', :'prod_b', 'B box', 6, 100) returning id as var_b \gset

set request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000001';
select app.create_business('Bakery A') as bid \gset
select t.ok((select count(*) from businesses) = 1, 'A sees only its own business');

insert into ingredients (business_id, name, base_unit, min_stock) values
  (:'bid', 'Harina', 'g', 1000), (:'bid', 'Mantequilla', 'g', 500), (:'bid', 'Chocolate', 'g', 300);
insert into ingredients (business_id, name, base_unit, kind) values (:'bid', 'Caja 12', 'pcs', 'packaging');
select id as harina from ingredients where name='Harina' \gset
select id as mante from ingredients where name='Mantequilla' \gset
select id as choco from ingredients where name='Chocolate' \gset
select id as caja from ingredients where name='Caja 12' \gset

select t.fails($$select convert_qty(1, 'kg', 'ml')$$, 'incompatible unit conversion rejected', 'Incompatible');
select t.ok(convert_qty(1.5, 'kg', 'g') = 1500, '1.5 kg = 1500 g');

insert into suppliers (business_id, name) values (:'bid', 'Proveedor A'), (:'bid', 'Proveedor B');
select id as sup_a from suppliers where name='Proveedor A' \gset
select id as sup_b from suppliers where name='Proveedor B' \gset
insert into supplier_ingredients (business_id, supplier_id, ingredient_id, presentation, package_qty, purchase_unit)
  values (:'bid', :'sup_a', :'choco', 'Bolsa 1 kg', 1, 'kg') returning id as si_a \gset
insert into supplier_ingredients (business_id, supplier_id, ingredient_id, presentation, package_qty, purchase_unit)
  values (:'bid', :'sup_b', :'choco', 'Bolsa 2 kg', 2, 'kg') returning id as si_b \gset
select t.fails(format($$insert into supplier_ingredients (business_id, supplier_id, ingredient_id, presentation, package_qty, purchase_unit) values (%L,%L,%L,'x',1,'l')$$, :'bid', :'sup_a', :'choco'), 'supplier presentation with incompatible unit rejected', 'Incompatible');
insert into supplier_prices (business_id, supplier_ingredient_id, package_price, base_unit_cost) values (:'bid', :'si_a', 185, 999), (:'bid', :'si_b', 340, 0);
select t.ok((select base_unit_cost from supplier_ingredient_latest_price where supplier_ingredient_id = :'si_a') = 0.185, 'price normalized to base unit (185/1000 g)');
select t.ok((select supplier_id from ingredient_cheapest_supplier where ingredient_id = :'choco') = :'sup_b', 'cheapest supplier = B (340/2kg)');
select t.fails(format($$update supplier_prices set package_price = 1 where supplier_ingredient_id = %L$$, :'si_a'), 'price history cannot be updated');

-- product, variant, packaging, recipe
insert into products (business_id, name) values (:'bid', 'Galleta chispas') returning id as prod \gset
insert into product_variants (business_id, product_id, name, units_per_variant, price) values (:'bid', :'prod', 'Caja 12', 12, 240) returning id as var12 \gset
insert into variant_packaging (business_id, variant_id, ingredient_id, quantity) values (:'bid', :'var12', :'caja', 1);
select app.create_recipe_version(:'prod', 24) as rv1 \gset
insert into recipe_items (business_id, recipe_version_id, ingredient_id, quantity, unit) values
  (:'bid', :'rv1', :'harina', 500, 'g'), (:'bid', :'rv1', :'mante', 0.25, 'kg'), (:'bid', :'rv1', :'choco', 200, 'g');
select t.ok((select quantity_base from recipe_items where ingredient_id = :'mante') = 250, 'recipe item normalized 0.25 kg -> 250 g');
select app.activate_recipe_version(:'rv1');
select t.fails(format($$insert into recipe_items (business_id, recipe_version_id, ingredient_id, quantity, unit) values (%L,%L,%L,1,'pcs')$$, :'bid', :'rv1', :'caja'), 'active recipe version is frozen', 'cannot be edited');
-- 0010: estimates fall back to the latest supplier price before any purchase
select t.ok((select unit_cost from ingredient_current_cost where ingredient_id = :'choco') = 0.17 and (select cost_source from ingredient_current_cost where ingredient_id = :'choco') = 'supplier_price', 'current cost falls back to latest supplier price');
select t.ok((select has_missing_costs from recipe_version_costs where recipe_version_id = :'rv1'), 'recipe without any price flags missing costs');
-- 0009: drafts
select app.create_recipe_version(:'prod', 30, :'rv1') as rv2 \gset
select t.ok((select count(*) from recipe_items where recipe_version_id = :'rv2') = 3, 'new version copies items from the active one');
select t.fails(format($$select app.create_recipe_version(%L, 10)$$, :'prod'), 'only one open draft per recipe', 'one_draft_per_recipe');
select t.fails(format($$select app.delete_recipe_draft(%L)$$, :'rv1'), 'active version cannot be deleted', 'Only draft');
select app.delete_recipe_draft(:'rv2');
select t.ok((select count(*) from recipe_versions where id = :'rv2') = 0 and (select count(*) from recipe_items where recipe_version_id = :'rv2') = 0, 'draft discarded with its items');
select t.fails(format($$select app.produce_batch(%L, 24)$$, :'prod'), 'production blocked with no stock (atomic)', 'Insufficient');
select t.ok((select count(*) from production_batches) = 0, 'failed production left no batch behind');

-- purchase
insert into purchases (business_id, supplier_id, reference) values (:'bid', :'sup_a', 'F-001') returning id as pur \gset
insert into purchase_items (business_id, purchase_id, ingredient_id, package_qty, purchase_unit, packages, package_price) values
  (:'bid', :'pur', :'harina', 1, 'kg', 4, 30),
  (:'bid', :'pur', :'mante', 1, 'kg', 1, 200),
  (:'bid', :'pur', :'caja', 1, 'pcs', 10, 5);
insert into purchase_items (business_id, purchase_id, ingredient_id, supplier_ingredient_id, package_qty, purchase_unit, packages, package_price, expires_on)
  values (:'bid', :'pur', :'choco', :'si_a', 1, 'kg', 1, 190, current_date + 90);
select t.ok((select count(*) from inventory_movements) = 0, 'pending purchase does not affect inventory');
select t.fails(format($$update purchases set status = 'received' where id = %L$$, :'pur'), 'client cannot set purchase status directly');
select app.receive_purchase(:'pur');
select app.receive_purchase(:'pur');
select t.ok((select count(*) from inventory_movements where source_type = 'purchase') = 4, 'receiving twice is idempotent (4 movements)');
select t.ok((select quantity from ingredient_stock where ingredient_id = :'harina') = 4000, 'harina stock 4000 g');
select t.ok((select reference_unit_cost from ingredients where id = :'choco') = 0.19, 'chocolate reference cost updated to 0.19/g');
select t.ok((select count(*) from supplier_prices where supplier_ingredient_id = :'si_a') = 2, 'purchase appended a price history row');
select t.fails(format($$insert into purchase_items (business_id, purchase_id, ingredient_id, package_qty, purchase_unit, packages, package_price) values (%L,%L,%L,1,'kg',1,1)$$, :'bid', :'pur', :'harina'), 'received purchase items are frozen', 'cannot be edited');

-- immutability
select t.fails(format($$update inventory_movements set quantity = 1 where ingredient_id = %L$$, :'harina'), 'client cannot update movements');
select t.fails($$delete from inventory_movements$$, 'client cannot delete movements');

-- advance production: 24 cookies
select app.produce_batch(:'prod', 24) as batch1 \gset
select t.ok((select quantity from finished_goods_stock where product_id = :'prod') = 24, 'advance batch put 24 cookies in finished stock');
select t.ok((select quantity from ingredient_stock where ingredient_id = :'harina') = 3500, 'advance batch consumed 500 g harina');
select t.ok((select round(unit_cost, 4) from production_batches where id = :'batch1') = round((500*0.03 + 250*0.2 + 200*0.19)/24.0, 4), 'batch unit cost from lot costs');
-- 0011: void an advance batch recorded by mistake
select app.produce_batch(:'prod', 2) as batch_x \gset
select t.fails(format($$select app.void_batch(%L, '')$$, :'batch_x'), 'voiding needs a reason', 'reason');
select app.void_batch(:'batch_x', 'capturé de más');
select app.void_batch(:'batch_x', 'otra vez');
select t.ok((select quantity from finished_goods_stock where product_id = :'prod') = 24 and (select quantity from ingredient_stock where ingredient_id = :'harina') = 3500, 'voided batch returned ingredients and removed its units');
select t.ok((select status::text from production_batches where id = :'batch_x') = 'voided', 'batch marked voided, not deleted');

-- order 1: 3 boxes of 12 = 36 cookies -> 24 from stock + 12 produced
insert into customers (business_id, name) values (:'bid', 'Cliente 1') returning id as cust \gset
insert into orders (business_id, customer_id) values (:'bid', :'cust') returning id as o1, order_number as o1n \gset
select t.fails(format($$insert into orders (business_id) values (%L)$$, :'bid'), 'orders need a customer or a name', 'orders_customer_present');
select t.fails(format($$insert into orders (business_id, customer_name) values (%L, '   ')$$, :'bid'), 'a blank name is not a customer', 'orders_customer_present');
insert into orders (business_id, customer_name) values (:'bid', '  Doña Rosa ') returning id as ow, order_number as own \gset
select t.ok((select customer_name from orders where id = :'ow') = 'Doña Rosa', 'occasional customer by name, trimmed');
update orders set customer_id = :'cust' where id = :'ow';
select t.ok((select customer_name is null from orders where id = :'ow'), 'linking a customer clears the typed name');
insert into order_items (business_id, order_id, variant_id, quantity, unit_price) values (:'bid', :'o1', :'var12', 3, 240);
select t.fails(format($$insert into order_items (business_id, order_id, variant_id, quantity, unit_price) values (%L,%L,%L,1,1)$$, :'bid', :'o1', :'var_b'), 'cannot reference another tenant''s variant (composite FK)');
select app.produce_order(:'o1');
select app.produce_order(:'o1');
select t.ok((select count(*) from production_batches where order_id = :'o1') = 1, 'producing twice created one batch only');
select t.ok((select quantity from finished_goods_stock where product_id = :'prod') = 0, 'order used 24 cookies from finished stock');
select t.ok((select quantity from ingredient_stock where ingredient_id = :'harina') = 3250, 'only the 12 missing cookies consumed ingredients (250 g)');
select t.ok((select quantity from ingredient_stock where ingredient_id = :'caja') = 7, 'packaging consumed: 3 boxes');
select t.ok((select cost_snapshot from order_items where order_id = :'o1') > 0, 'cost snapshot stored on item');
select t.fails(format($$update order_items set quantity = 10 where order_id = %L$$, :'o1'), 'produced order items cannot be edited directly', 'use the order edit flow');
select t.fails(format($$select app.void_batch(%L, 'x')$$, :'batch1'), 'batch whose units were sold cannot be voided', 'already used');
select t.fails(format($$update orders set discount = 50 where id = %L$$, :'o1'), 'produced order discount locked', 'can no longer change');
update orders set notes = 'tocar timbre' where id = :'o1';
select t.ok((select notes from orders where id = :'o1') = 'tocar timbre', 'produced order notes still editable');

-- payments independent from status
insert into payments (business_id, order_id, amount, method) values (:'bid', :'o1', 300, 'cash');
select t.ok((select payment_status::text from order_balances where order_id = :'o1') = 'partial', 'partial payment');
select t.fails(format($$update payments set amount = 1 where order_id = %L$$, :'o1'), 'payment amount immutable');

-- cancel produced order
select t.fails(format($$select app.cancel_order(%L, 'x')$$, :'o1'), 'cancel of produced order requires a decision', 'DECISION_REQUIRED');
select app.cancel_order(:'o1', 'cliente canceló', true, true);
select app.cancel_order(:'o1', 'again', true, true);
select t.ok((select quantity from ingredient_stock where ingredient_id = :'harina') = 3500, 'ingredients of order batch returned (not those of advance batch)');
select t.ok((select quantity from ingredient_stock where ingredient_id = :'caja') = 10, 'packaging returned');
select t.ok((select quantity from finished_goods_stock where product_id = :'prod') = 24, 'finished goods from stock returned to stock');
select t.ok((select count(*) from inventory_movements where movement_type = 'reversal' and source_type = 'order_cancellation') = 4, 'one reversal per original movement (no duplicates)');

-- order 2: produce, cancel keeping consumption
insert into orders (business_id, customer_id) values (:'bid', :'cust') returning id as o2, order_number as o2n \gset
select t.ok(:own = :o1n + 1 and :o2n = :own + 1, 'sequential order numbers');
insert into order_items (business_id, order_id, variant_id, quantity, unit_price) values (:'bid', :'o2', :'var12', 1, 240);
select app.produce_order(:'o2', false);
select t.ok((select quantity from finished_goods_stock where product_id = :'prod') = 24, 'use_stock=false left finished stock untouched');
select app.cancel_order(:'o2', 'no', false, null);
select t.ok((select quantity from ingredient_stock where ingredient_id = :'harina') = 3250, 'cancel without return keeps consumption');
select t.ok((select cancel_returned_ingredients from orders where id = :'o2') = false, 'decision recorded');

-- insufficient stock is atomic
insert into orders (business_id, customer_id) values (:'bid', :'cust') returning id as o3 \gset
insert into order_items (business_id, order_id, variant_id, quantity, unit_price) values (:'bid', :'o3', :'var12', 100, 240);
select t.fails(format($$select app.produce_order(%L)$$, :'o3'), 'big order fails on insufficient stock', 'Insufficient');
select t.ok((select quantity from finished_goods_stock where product_id = :'prod') = 24 and (select status::text from orders where id = :'o3') = 'pending', 'failed order changed nothing');

-- manual adjustment needs reason
select t.fails(format($$select app.record_inventory_adjustment(%L, 'waste', 100, 'g', '')$$, :'harina'), 'adjustment without reason rejected', 'reason');
select app.record_inventory_adjustment(:'harina', 'waste', 0.1, 'kg', 'se mojó');
select t.ok((select quantity from ingredient_stock where ingredient_id = :'harina') = 3150, 'waste recorded via movement');

-- tenant isolation from B's side
set request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';
select t.ok((select count(*) from ingredients) = 0, 'B sees none of A''s ingredients');
select t.ok((select count(*) from inventory_movements) = 0, 'B sees none of A''s movements');
select t.ok((select count(*) from orders) = 0, 'B sees none of A''s orders');
select t.fails(format($$insert into products (business_id, name) values (%L, 'hack')$$, :'bid'), 'B cannot insert into A''s business', 'row-level security');
update ingredients set name = 'hacked' where id = :'harina';
select t.fails(format($$select app.produce_order(%L)$$, :'o3'), 'B cannot run A''s order RPC', 'Not a member');
select t.fails(format($$select app.record_inventory_adjustment(%L, 'waste', 1, 'g', 'x')$$, :'harina'), 'B cannot adjust A''s inventory', 'Not a member');
select t.fails(format($$update products set business_id = %L where id = %L$$, :'bid', :'prod_b'), 'B cannot move its row into A''s tenant');
select t.ok((select count(*) from storage.objects) = 0, 'storage visible rows limited');
select t.fails(format($$insert into storage.objects (bucket_id, name) values ('receipts', %L)$$, :'bid' || '/x.pdf'), 'B cannot upload into A''s storage folder', 'row-level security');
insert into storage.objects (bucket_id, name) values ('receipts', :'bid_b' || '/r.pdf');

reset role;
select t.ok((select name from ingredients where id = :'harina') = 'Harina', 'B''s update of A''s ingredient affected nothing');
select t.fails($$update inventory_movements set quantity = 1$$, 'even the DB owner cannot rewrite movements', 'append-only');
\echo ALL TESTS PASSED
