-- =============================================================================
-- 0007 PAYMENTS, INVOICES (CFDI-ready), EXPENSES
-- =============================================================================
-- Order status, payment status and invoice status are independent.
-- Payment status is DERIVED (never stored) from non-voided payments.
-- Financial rows are never deleted: payments/expenses are voided with a reason.
-- =============================================================================

create type public.payment_method as enum ('cash', 'transfer');
create type public.payment_status as enum ('unpaid', 'partial', 'paid');
create type public.invoice_status as enum ('not_requested', 'pending', 'invoiced', 'cancelled');

create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  order_id     uuid not null,
  paid_at      timestamptz not null default now(),
  amount       numeric(14,2) not null check (amount > 0),
  method       public.payment_method not null,
  reference    text,
  notes        text,
  created_by   uuid references auth.users(id) default auth.uid(),
  created_at   timestamptz not null default now(),
  voided_at    timestamptz,
  voided_by    uuid references auth.users(id),
  void_reason  text,
  unique (business_id, id),
  foreign key (business_id, order_id) references public.orders(business_id, id),
  check (voided_at is null or length(trim(coalesce(void_reason, ''))) > 0)
);
create index on public.payments (order_id);

-- Payments: amount/order/method are immutable after insert; only voiding is allowed.
create or replace function private.payment_guard()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then raise exception 'Payments cannot be deleted; void them' using errcode = '42501'; end if;
  if old.voided_at is not null then raise exception 'Payment already voided' using errcode = '42501'; end if;
  if (new.amount, new.order_id, new.method, new.paid_at) is distinct from (old.amount, old.order_id, old.method, old.paid_at) then
    raise exception 'Payment amounts cannot be edited; void and re-register' using errcode = '42501';
  end if;
  if new.voided_at is not null then new.voided_by := auth.uid(); end if;
  return new;
end $$;
create trigger trg_payments_guard before update or delete on public.payments
  for each row execute function private.payment_guard();

-- Optional rule: no payments on cancelled orders.
create or replace function private.payment_order_check()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.orders where id = new.order_id and status = 'cancelled') then
    raise exception 'Cannot register payments on a cancelled order';
  end if;
  return new;
end $$;
create trigger trg_payments_order_check before insert on public.payments
  for each row execute function private.payment_order_check();

create view public.order_balances with (security_invoker = true) as
select t.business_id, t.order_id, o.order_number, o.status as order_status, o.customer_id,
       t.total,
       coalesce(p.paid, 0) as paid,
       t.total - coalesce(p.paid, 0) as balance,
       case when coalesce(p.paid, 0) <= 0 then 'unpaid'
            when coalesce(p.paid, 0) < t.total then 'partial'
            else 'paid' end::public.payment_status as payment_status
from public.order_totals t
join public.orders o on o.id = t.order_id
left join (select order_id, sum(amount) as paid from public.payments where voided_at is null group by order_id) p
  on p.order_id = t.order_id;

-- -----------------------------------------------------------------------------
-- Invoices: one per order for the MVP (information management only, no PAC).
-- -----------------------------------------------------------------------------
create table public.order_invoices (
  order_id            uuid primary key,
  business_id         uuid not null references public.businesses(id),
  invoice_required    boolean not null default false,
  status              public.invoice_status not null default 'not_requested',
  fiscal_profile_id   uuid,
  invoice_date        date,
  cfdi_uuid           uuid,
  series              text,
  folio               text,
  xml_path            text,       -- Storage: invoices/{business_id}/...
  pdf_path            text,
  notes               text,
  -- future PAC integration
  pac_provider        text,
  pac_payload         jsonb,
  updated_at          timestamptz not null default now(),
  unique (business_id, order_id),
  foreign key (business_id, order_id) references public.orders(business_id, id),
  foreign key (business_id, fiscal_profile_id) references public.customer_fiscal_profiles(business_id, id),
  check (status <> 'invoiced' or (cfdi_uuid is not null and invoice_date is not null)),
  check (invoice_required or status = 'not_requested')
);
create unique index on public.order_invoices (business_id, cfdi_uuid) where cfdi_uuid is not null;
create trigger trg_invoices_touch before update on public.order_invoices
  for each row execute function private.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Expenses
-- -----------------------------------------------------------------------------
create table public.expenses (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses(id),
  category_id     uuid not null,                     -- categories.kind = 'expense'
  description     text not null,
  amount          numeric(14,2) not null check (amount > 0),
  expense_date    date not null default current_date,
  payment_method  public.payment_method not null,
  receipt_path    text,                              -- Storage: receipts/{business_id}/...
  created_by      uuid references auth.users(id) default auth.uid(),
  created_at      timestamptz not null default now(),
  voided_at       timestamptz,
  void_reason     text,
  unique (business_id, id),
  foreign key (business_id, category_id) references public.categories(business_id, id),
  check (voided_at is null or length(trim(coalesce(void_reason, ''))) > 0)
);
create index on public.expenses (business_id, expense_date desc);

create trigger trg_expenses_no_delete before delete on public.expenses
  for each row execute function private.forbid_mutation();

select private.install_tenant_policies('public.payments', 'crud');
select private.install_tenant_policies('public.order_invoices', 'crud');
select private.install_tenant_policies('public.expenses', 'crud');
grant select on public.order_balances to authenticated;
