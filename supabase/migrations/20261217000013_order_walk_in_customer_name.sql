-- Orders may belong to a registered customer OR to an occasional customer
-- typed by name (no customer record). One of the two is required.
-- Replaces the stricter rule from 0012.

alter table public.orders drop constraint if exists orders_customer_required;

alter table public.orders add column customer_name text;
alter table public.orders add constraint orders_customer_name_len
  check (customer_name is null or char_length(customer_name) between 1 and 120);

-- NOT VALID: older orders without a customer stay as they are; new and updated rows are checked.
alter table public.orders add constraint orders_customer_present
  check (customer_id is not null or nullif(btrim(customer_name), '') is not null) not valid;

-- Keep a single source of truth: a linked customer wins over a typed name.
create or replace function private.order_customer_normalize()
returns trigger language plpgsql as $$
begin
  if new.customer_id is not null then
    new.customer_name := null;
  else
    new.customer_name := nullif(btrim(new.customer_name), '');
  end if;
  return new;
end $$;
create trigger trg_orders_customer_normalize before insert or update of customer_id, customer_name on public.orders
  for each row execute function private.order_customer_normalize();

-- Customer (linked or typed) and discount are locked once the order leaves "pending".
create or replace function private.order_header_guard()
returns trigger language plpgsql as $$
begin
  if private.is_client() and old.status <> 'pending'
     and (new.customer_id is distinct from old.customer_id
          or new.customer_name is distinct from old.customer_name
          or new.discount is distinct from old.discount) then
    raise exception 'Order is %; customer and discount can no longer change', old.status using errcode = '42501';
  end if;
  return new;
end $$;

-- Expose the typed name to balance listings (new column appended at the end).
create or replace view public.order_balances with (security_invoker = true) as
select t.business_id, t.order_id, o.order_number, o.status as order_status, o.customer_id,
       t.total,
       coalesce(p.paid, 0) as paid,
       t.total - coalesce(p.paid, 0) as balance,
       case when coalesce(p.paid, 0) <= 0 then 'unpaid'
            when coalesce(p.paid, 0) < t.total then 'partial'
            else 'paid' end::public.payment_status as payment_status,
       o.customer_name
from public.order_totals t
join public.orders o on o.id = t.order_id
left join (select order_id, sum(amount) as paid from public.payments where voided_at is null group by order_id) p
  on p.order_id = t.order_id;

grant insert (customer_name) on public.orders to authenticated;
grant update (customer_name) on public.orders to authenticated;
