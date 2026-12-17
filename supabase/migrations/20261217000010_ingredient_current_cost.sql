-- =============================================================================
-- 0010 CURRENT INGREDIENT COST for estimates.
-- Before the first purchase is received an ingredient has no reference cost,
-- which left every new recipe "without cost". Estimates now use:
--   1. reference_unit_cost (last received purchase), else
--   2. the most recently recorded supplier price (any active presentation).
-- Real costs keep coming from lots (FEFO) in production snapshots.
-- =============================================================================
create view public.ingredient_current_cost with (security_invoker = true) as
select i.business_id, i.id as ingredient_id,
       coalesce(i.reference_unit_cost, lp.base_unit_cost)                         as unit_cost,
       case when i.reference_unit_cost is not null then 'purchase'
            when lp.base_unit_cost is not null then 'supplier_price' end            as cost_source
from public.ingredients i
left join lateral (
  select l.base_unit_cost from public.supplier_ingredient_latest_price l
  where l.ingredient_id = i.id
  order by l.price_updated_at desc, l.base_unit_cost asc limit 1) lp on true;

drop view public.variant_costs;
drop view public.recipe_version_costs;

create view public.recipe_version_costs with (security_invoker = true) as
select rv.business_id, rv.id as recipe_version_id, r.product_id, rv.version_no, rv.status, rv.yield_qty,
       sum(ri.quantity_base * coalesce(c.unit_cost, 0))                as batch_cost,
       sum(ri.quantity_base * coalesce(c.unit_cost, 0)) / rv.yield_qty as unit_cost,
       bool_or(c.unit_cost is null)                                    as has_missing_costs
from public.recipe_versions rv
join public.recipes r on r.id = rv.recipe_id
join public.recipe_items ri on ri.recipe_version_id = rv.id
join public.ingredient_current_cost c on c.ingredient_id = ri.ingredient_id
group by rv.business_id, rv.id, r.product_id, rv.version_no, rv.status, rv.yield_qty;

create view public.variant_costs with (security_invoker = true) as
select v.business_id, v.id as variant_id, v.product_id, v.name, v.units_per_variant, v.price,
       rc.unit_cost * v.units_per_variant                                     as product_cost,
       coalesce(pk.packaging_cost, 0)                                         as packaging_cost,
       rc.unit_cost * v.units_per_variant + coalesce(pk.packaging_cost, 0)    as total_cost,
       v.price - (rc.unit_cost * v.units_per_variant + coalesce(pk.packaging_cost, 0)) as contribution_margin
from public.product_variants v
left join public.recipe_version_costs rc on rc.product_id = v.product_id and rc.status = 'active'
left join lateral (
  select sum(vp.quantity * coalesce(c.unit_cost, 0)) as packaging_cost
  from public.variant_packaging vp join public.ingredient_current_cost c on c.ingredient_id = vp.ingredient_id
  where vp.variant_id = v.id) pk on true;

grant select on public.ingredient_current_cost, public.recipe_version_costs, public.variant_costs to authenticated;
