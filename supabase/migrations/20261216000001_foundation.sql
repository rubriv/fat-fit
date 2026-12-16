-- =============================================================================
-- 0001 FOUNDATION: tenancy, profiles, membership, units, counters, audit
-- =============================================================================
-- Conventions
--   * Every tenant-owned table has business_id uuid NOT NULL and UNIQUE(business_id, id)
--     so children can use composite FKs (business_id, parent_id) -> parent(business_id, id).
--     This makes cross-tenant references impossible at the database level.
--   * Money: numeric(14,2). Quantities: numeric(14,4). Unit costs: numeric(16,6).
--   * Historical rows are never deleted. Catalog rows are deactivated (is_active=false).
--   * Business logic that touches inventory lives in SECURITY DEFINER functions in
--     schema "app" with search_path = '' and an explicit membership check.
-- =============================================================================

create schema if not exists app;      -- callable RPCs (exposed through PostgREST)
create schema if not exists private;  -- internal helpers (NOT exposed)

grant usage on schema app to authenticated;
revoke all on schema private from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.member_role as enum ('owner', 'admin', 'staff');
create type public.member_status as enum ('active', 'invited', 'disabled');
create type public.unit as enum ('g', 'kg', 'ml', 'l', 'pcs');
create type public.unit_dimension as enum ('mass', 'volume', 'count');

-- -----------------------------------------------------------------------------
-- Units
-- -----------------------------------------------------------------------------
create or replace function public.unit_dimension_of(u public.unit)
returns public.unit_dimension language sql immutable parallel safe as $$
  select case u
    when 'g' then 'mass' when 'kg' then 'mass'
    when 'ml' then 'volume' when 'l' then 'volume'
    when 'pcs' then 'count' end::public.unit_dimension
$$;

create or replace function public.unit_factor(u public.unit)
returns numeric language sql immutable parallel safe as $$
  select case u when 'kg' then 1000 when 'l' then 1000 else 1 end::numeric
$$;

-- Converts qty from one unit to another. Raises on incompatible dimensions.
create or replace function public.convert_qty(qty numeric, from_unit public.unit, to_unit public.unit)
returns numeric language plpgsql immutable parallel safe as $$
begin
  if public.unit_dimension_of(from_unit) <> public.unit_dimension_of(to_unit) then
    raise exception 'Incompatible units: % -> %', from_unit, to_unit
      using errcode = '22023';
  end if;
  return qty * public.unit_factor(from_unit) / public.unit_factor(to_unit);
end $$;

-- -----------------------------------------------------------------------------
-- Businesses (tenants)
-- -----------------------------------------------------------------------------
create table public.businesses (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null check (length(trim(name)) between 1 and 120),
  slug                  text unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  timezone              text not null default 'America/Mexico_City',
  currency              char(3) not null default 'MXN',
  -- Inventory policy: negative stock is blocked unless this is true AND the
  -- caller explicitly passes allow_negative = true with a reason.
  allow_negative_stock  boolean not null default false,
  -- Whether purchase taxes are part of ingredient cost (false = IVA acreditable).
  purchase_tax_is_cost  boolean not null default false,
  logo_path             text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Membership (user <-> business, with role). Future: permissions table.
-- -----------------------------------------------------------------------------
create table public.business_members (
  business_id  uuid not null references public.businesses(id) on delete restrict,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         public.member_role not null default 'staff',
  status       public.member_status not null default 'active',
  created_at   timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index on public.business_members (user_id);

-- -----------------------------------------------------------------------------
-- Per-business sequential counters (order numbers, etc.)
-- -----------------------------------------------------------------------------
create table public.business_counters (
  business_id  uuid not null references public.businesses(id),
  counter_key  text not null,
  last_value   bigint not null default 0,
  primary key (business_id, counter_key)
);

-- -----------------------------------------------------------------------------
-- Audit log (append only)
-- -----------------------------------------------------------------------------
create table public.audit_log (
  id           bigint generated always as identity primary key,
  business_id  uuid not null references public.businesses(id),
  actor_id     uuid references auth.users(id),
  entity       text not null,
  entity_id    uuid,
  action       text not null,
  data         jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index on public.audit_log (business_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function private.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create trigger trg_businesses_touch before update on public.businesses
  for each row execute function private.touch_updated_at();
create trigger trg_profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

-- Membership checks. SECURITY DEFINER so RLS policies can call them without
-- recursing into business_members' own policies.
create or replace function private.is_member(bid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.business_members m
    where m.business_id = bid and m.user_id = auth.uid() and m.status = 'active')
$$;

create or replace function private.has_role(bid uuid, roles public.member_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.business_members m
    where m.business_id = bid and m.user_id = auth.uid()
      and m.status = 'active' and m.role = any(roles))
$$;

-- Raises unless the current user is an active member (optionally with role).
create or replace function private.assert_member(bid uuid, roles public.member_role[] default null)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if roles is null and not private.is_member(bid) then
    raise exception 'Not a member of this business' using errcode = '42501';
  end if;
  if roles is not null and not private.has_role(bid, roles) then
    raise exception 'Insufficient role' using errcode = '42501';
  end if;
end $$;

grant usage on schema private to authenticated;  -- needed so policies can call helpers
grant execute on function private.is_member(uuid), private.has_role(uuid, public.member_role[])
  to authenticated;

create or replace function private.audit(bid uuid, p_entity text, p_entity_id uuid, p_action text, p_data jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (business_id, actor_id, entity, entity_id, action, data)
  values (bid, auth.uid(), p_entity, p_entity_id, p_action, coalesce(p_data, '{}'::jsonb));
$$;

create or replace function private.next_counter(bid uuid, key text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v bigint;
begin
  insert into public.business_counters (business_id, counter_key, last_value)
  values (bid, key, 1)
  on conflict (business_id, counter_key)
  do update set last_value = public.business_counters.last_value + 1
  returning last_value into v;
  return v;
end $$;

-- Blocks UPDATE/DELETE on append-only tables.
create or replace function private.forbid_mutation()
returns trigger language plpgsql as $$
begin
  raise exception '% is append-only; record a new row instead', tg_table_name
    using errcode = '42501';
end $$;

create trigger trg_audit_log_immutable before update or delete on public.audit_log
  for each row execute function private.forbid_mutation();

-- New auth user -> profile row
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- -----------------------------------------------------------------------------
-- RPC: create a business; caller becomes owner. (Onboarding)
-- -----------------------------------------------------------------------------
create or replace function app.create_business(p_name text, p_timezone text default 'America/Mexico_City')
returns uuid language plpgsql security definer set search_path = '' as $$
declare bid uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  insert into public.businesses (name, timezone) values (p_name, p_timezone) returning id into bid;
  insert into public.business_members (business_id, user_id, role) values (bid, auth.uid(), 'owner');
  perform private.audit(bid, 'business', bid, 'create', jsonb_build_object('name', p_name));
  return bid;
end $$;
grant execute on function app.create_business(text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.businesses enable row level security;
alter table public.profiles enable row level security;
alter table public.business_members enable row level security;
alter table public.business_counters enable row level security;
alter table public.audit_log enable row level security;

create policy businesses_select on public.businesses for select to authenticated
  using (private.is_member(id));
create policy businesses_update on public.businesses for update to authenticated
  using (private.has_role(id, '{owner,admin}')) with check (private.has_role(id, '{owner,admin}'));
-- No insert policy: businesses are created through app.create_business().
-- No delete policy: businesses are never physically deleted.

create policy profiles_self_select on public.profiles for select to authenticated
  using (id = auth.uid() or exists (
    select 1 from public.business_members me
    join public.business_members other on other.business_id = me.business_id
    where me.user_id = auth.uid() and other.user_id = profiles.id));
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy members_select on public.business_members for select to authenticated
  using (private.is_member(business_id));
create policy members_manage on public.business_members for all to authenticated
  using (private.has_role(business_id, '{owner}')) with check (private.has_role(business_id, '{owner}'));

create policy audit_select on public.audit_log for select to authenticated
  using (private.has_role(business_id, '{owner,admin}'));
-- business_counters: no client policies (only via security definer functions).

grant select, update on public.businesses to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.business_members to authenticated;
grant select on public.audit_log to authenticated;

-- A row can never move to another tenant.
create or replace function private.lock_business_id()
returns trigger language plpgsql as $$
begin
  if new.business_id is distinct from old.business_id then
    raise exception 'business_id cannot change' using errcode = '42501';
  end if;
  return new;
end $$;

-- Generic policy installer for ordinary tenant tables.
--   mode 'crud'      : members read; owner/admin/staff insert+update (no delete)
--   mode 'readonly'  : members read; writes only through SECURITY DEFINER RPCs
create or replace function private.install_tenant_policies(tbl regclass, mode text)
returns void language plpgsql as $$
begin
  execute format('alter table %s enable row level security', tbl);
  execute format('create policy tenant_select on %s for select to authenticated using (private.is_member(business_id))', tbl);
  execute format('grant select on %s to authenticated', tbl);
  execute format('create trigger trg_lock_business_id before update on %s for each row execute function private.lock_business_id()', tbl);
  if mode = 'crud' then
    execute format('create policy tenant_insert on %s for insert to authenticated with check (private.is_member(business_id))', tbl);
    execute format('create policy tenant_update on %s for update to authenticated using (private.is_member(business_id)) with check (private.is_member(business_id))', tbl);
    execute format('grant insert, update on %s to authenticated', tbl);
  end if;
end $$;
