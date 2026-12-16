-- =============================================================================
-- 0002 CATALOGS: categories, products, variants, ingredients, suppliers,
--                supplier prices (append-only history), customers, fiscal profiles
-- =============================================================================

create type public.category_kind as enum ('product', 'ingredient', 'expense');
create type public.ingredient_kind as enum ('ingredient', 'packaging');
create type public.price_source as enum ('manual', 'purchase');

-- -----------------------------------------------------------------------------
create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  kind         public.category_kind not null,
  name         text not null check (length(trim(name)) between 1 and 80),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, kind, name)
);

-- -----------------------------------------------------------------------------
-- Products: the thing that is baked (e.g. "Chocolate Chip Cookie").
-- Finished-goods inventory and recipes are tracked in product units
-- (e.g. 1 cookie). Variants are sellable presentations (box of 6/12/24).
-- -----------------------------------------------------------------------------
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  name         text not null check (length(trim(name)) between 1 and 120),
  description  text,
  image_path   text,                         -- Storage: product-images/{business_id}/...
  category_id  uuid,
  unit_label   text not null default 'pieza', -- how one product unit is called
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, name),
  foreign key (business_id, category_id) references public.categories(business_id, id)
);

create table public.product_variants (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references public.businesses(id),
  product_id        uuid not null,
  name              text not null check (length(trim(name)) between 1 and 120),
  units_per_variant numeric(14,4) not null check (units_per_variant > 0), -- e.g. 12 cookies
  price             numeric(14,2) not null check (price >= 0),
  sku               text,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (business_id, id),
  unique (product_id, name),
  foreign key (business_id, product_id) references public.products(business_id, id)
);

-- -----------------------------------------------------------------------------
-- Ingredients (also packaging supplies, kind = 'packaging')
-- -----------------------------------------------------------------------------
create table public.ingredients (
  id                       uuid primary key default gen_random_uuid(),
  business_id              uuid not null references public.businesses(id),
  kind                     public.ingredient_kind not null default 'ingredient',
  name                     text not null check (length(trim(name)) between 1 and 120),
  description              text,
  category_id              uuid,
  base_unit                public.unit not null,
  min_stock                numeric(14,4) not null default 0 check (min_stock >= 0), -- in base_unit
  tracks_expiration        boolean not null default false,
  -- Reference cost per base unit, used for recipe estimates. Updated from received
  -- purchases (or manually); history lives in supplier_prices / inventory_lots.
  reference_unit_cost      numeric(16,6),
  reference_cost_updated_at timestamptz,
  is_active                boolean not null default true,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, name),
  foreign key (business_id, category_id) references public.categories(business_id, id)
);

-- base_unit is fixed once movements exist (enforced in 0004).

-- Packaging consumed per sold variant (e.g. 1 box + 1 sticker per "Box of 12").
create table public.variant_packaging (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references public.businesses(id),
  variant_id     uuid not null,
  ingredient_id  uuid not null,
  quantity       numeric(14,4) not null check (quantity > 0),   -- in ingredient base unit
  unique (business_id, id),
  unique (variant_id, ingredient_id),
  foreign key (business_id, variant_id) references public.product_variants(business_id, id),
  foreign key (business_id, ingredient_id) references public.ingredients(business_id, id)
);

-- -----------------------------------------------------------------------------
-- Suppliers
-- -----------------------------------------------------------------------------
create table public.suppliers (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses(id),
  name            text not null check (length(trim(name)) between 1 and 120),
  legal_name      text,
  tax_id          text,               -- RFC
  phone           text,
  email           text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  address         text,
  contact_person  text,
  notes           text,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, name)
);

-- What a supplier sells for an ingredient ("Chocolate 1 kg bag").
create table public.supplier_ingredients (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references public.businesses(id),
  supplier_id    uuid not null,
  ingredient_id  uuid not null,
  presentation   text not null,                                   -- "Bolsa 1 kg"
  package_qty    numeric(14,4) not null check (package_qty > 0),  -- 1
  purchase_unit  public.unit not null,                            -- kg
  supplier_code  text,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  unique (business_id, id),
  unique (supplier_id, ingredient_id, presentation),
  foreign key (business_id, supplier_id) references public.suppliers(business_id, id),
  foreign key (business_id, ingredient_id) references public.ingredients(business_id, id)
);

create or replace function private.check_supplier_ingredient_unit()
returns trigger language plpgsql as $$
declare bu public.unit;
begin
  select base_unit into bu from public.ingredients where id = new.ingredient_id;
  perform public.convert_qty(1, new.purchase_unit, bu);  -- raises if incompatible
  return new;
end $$;
create trigger trg_supplier_ingredient_unit before insert or update on public.supplier_ingredients
  for each row execute function private.check_supplier_ingredient_unit();

-- Append-only price history. Never updated, never deleted.
create table public.supplier_prices (
  id                     uuid primary key default gen_random_uuid(),
  business_id            uuid not null references public.businesses(id),
  supplier_ingredient_id uuid not null,
  package_price          numeric(14,2) not null check (package_price >= 0),
  base_unit_cost         numeric(16,6) not null,   -- normalized to ingredient base unit
  source                 public.price_source not null default 'manual',
  purchase_id            uuid,                     -- set when source = 'purchase'
  recorded_at            timestamptz not null default now(),
  recorded_by            uuid references auth.users(id) default auth.uid(),
  unique (business_id, id),
  foreign key (business_id, supplier_ingredient_id) references public.supplier_ingredients(business_id, id)
);
create index on public.supplier_prices (supplier_ingredient_id, recorded_at desc);

create trigger trg_supplier_prices_immutable before update or delete on public.supplier_prices
  for each row execute function private.forbid_mutation();

-- Normalizes base_unit_cost on insert, whatever the client sent.
create or replace function private.normalize_supplier_price()
returns trigger language plpgsql as $$
declare si record; bu public.unit;
begin
  select s.package_qty, s.purchase_unit, i.base_unit into si
  from public.supplier_ingredients s join public.ingredients i on i.id = s.ingredient_id
  where s.id = new.supplier_ingredient_id;
  new.base_unit_cost := new.package_price / public.convert_qty(si.package_qty, si.purchase_unit, si.base_unit);
  new.recorded_by := coalesce(new.recorded_by, auth.uid());
  return new;
end $$;
create trigger trg_supplier_prices_normalize before insert on public.supplier_prices
  for each row execute function private.normalize_supplier_price();

-- Latest price per supplier presentation + comparison helpers.
create view public.supplier_ingredient_latest_price with (security_invoker = true) as
select distinct on (sp.supplier_ingredient_id)
  si.business_id, si.ingredient_id, si.supplier_id, si.id as supplier_ingredient_id,
  si.presentation, si.package_qty, si.purchase_unit,
  sp.package_price, sp.base_unit_cost, sp.recorded_at as price_updated_at, sp.source
from public.supplier_ingredients si
join public.supplier_prices sp on sp.supplier_ingredient_id = si.id
where si.is_active
order by sp.supplier_ingredient_id, sp.recorded_at desc;

create view public.ingredient_cheapest_supplier with (security_invoker = true) as
select distinct on (ingredient_id) *
from public.supplier_ingredient_latest_price
order by ingredient_id, base_unit_cost asc;

-- -----------------------------------------------------------------------------
-- Customers + Mexican fiscal profiles (several per customer)
-- -----------------------------------------------------------------------------
create table public.customers (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  name         text not null check (length(trim(name)) between 1 and 120),
  phone        text,
  email        text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  address      text,
  notes        text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (business_id, id)
);
create index on public.customers (business_id, name);

create table public.customer_fiscal_profiles (
  id                 uuid primary key default gen_random_uuid(),
  business_id        uuid not null references public.businesses(id),
  customer_id        uuid not null,
  rfc                text not null check (upper(rfc) ~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$'),
  legal_name         text not null,
  fiscal_postal_code text not null check (fiscal_postal_code ~ '^[0-9]{5}$'),
  tax_regime         text not null check (tax_regime ~ '^[0-9]{3}$'),   -- SAT c_RegimenFiscal
  cfdi_use           text not null check (cfdi_use ~ '^[A-Z0-9]{3,4}$'), -- SAT c_UsoCFDI (G03, S01...)
  is_default         boolean not null default false,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, customer_id) references public.customers(business_id, id)
);
create unique index one_default_fiscal_profile on public.customer_fiscal_profiles (customer_id)
  where is_default and is_active;

-- -----------------------------------------------------------------------------
-- Touch + RLS
-- -----------------------------------------------------------------------------
create trigger trg_products_touch before update on public.products for each row execute function private.touch_updated_at();
create trigger trg_variants_touch before update on public.product_variants for each row execute function private.touch_updated_at();
create trigger trg_ingredients_touch before update on public.ingredients for each row execute function private.touch_updated_at();
create trigger trg_suppliers_touch before update on public.suppliers for each row execute function private.touch_updated_at();
create trigger trg_customers_touch before update on public.customers for each row execute function private.touch_updated_at();

select private.install_tenant_policies('public.categories', 'crud');
select private.install_tenant_policies('public.products', 'crud');
select private.install_tenant_policies('public.product_variants', 'crud');
select private.install_tenant_policies('public.ingredients', 'crud');
select private.install_tenant_policies('public.variant_packaging', 'crud');
select private.install_tenant_policies('public.suppliers', 'crud');
select private.install_tenant_policies('public.supplier_ingredients', 'crud');
select private.install_tenant_policies('public.customers', 'crud');
select private.install_tenant_policies('public.customer_fiscal_profiles', 'crud');

-- supplier_prices: members can append manual prices, never edit.
alter table public.supplier_prices enable row level security;
create policy tenant_select on public.supplier_prices for select to authenticated using (private.is_member(business_id));
create policy tenant_insert on public.supplier_prices for insert to authenticated
  with check (private.is_member(business_id) and source = 'manual' and purchase_id is null);
grant select, insert on public.supplier_prices to authenticated;
grant select on public.supplier_ingredient_latest_price, public.ingredient_cheapest_supplier to authenticated;

-- variant_packaging is a pure configuration table: allow delete.
create policy tenant_delete on public.variant_packaging for delete to authenticated using (private.is_member(business_id));
grant delete on public.variant_packaging to authenticated;
