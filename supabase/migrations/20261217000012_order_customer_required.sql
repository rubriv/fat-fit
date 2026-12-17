-- =============================================================================
-- 0012 EVERY ORDER BELONGS TO A CUSTOMER
-- FatFit takes and ships orders; it is not a point of sale, so there are no
-- walk-in ("mostrador") orders. NOT VALID keeps any legacy rows readable while
-- every new or updated order must name a customer.
-- =============================================================================
alter table public.orders
  add constraint orders_customer_required check (customer_id is not null) not valid;
