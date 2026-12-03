-- =====================================================================
-- नया RATE - database schema for Neon (plain PostgreSQL)   [fresh install]
-- Run once in the Neon SQL Editor (as the default owner role).
-- (Existing database from the first version? run database/migrations/001_stores.sql instead.)
--
-- Model:  tenant (admin account)  ->  stores  ->  products / customers / messages
-- Isolation: every data row has tenant_id AND store_id. Row-Level Security lets the
-- low-privilege role `app_rls` touch a row only when it belongs to the current tenant
-- AND the current store is approved (active) and its service period has not ended.
-- =====================================================================

-- ---------- Core / auth tables (touched only by trusted server code) ----

create table public.tenants (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 80),
  status      text not null default 'active' check (status in ('active','suspended')),
  created_at  timestamptz not null default now()
);

create table public.users (
  id                    uuid primary key default gen_random_uuid(),
  email                 text not null unique check (email = lower(email) and char_length(email) between 5 and 120),
  password_hash         text not null,
  role                  text not null check (role in ('owner','admin')),
  tenant_id             uuid references public.tenants(id) on delete cascade,
  full_name             text not null check (char_length(full_name) between 2 and 80),
  phone                 text,
  must_change_password  boolean not null default false,
  failed_attempts       int not null default 0,
  locked_until          timestamptz,
  created_at            timestamptz not null default now(),
  check ((role = 'owner' and tenant_id is null) or (role = 'admin' and tenant_id is not null))
);
create index on public.users (tenant_id);
create unique index only_one_owner on public.users (role) where role = 'owner';

create table public.sessions (
  id          text primary key,                     -- sha256 of the cookie token (token itself is never stored)
  user_id     uuid not null references public.users(id) on delete cascade,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now()
);
create index on public.sessions (user_id);
create index on public.sessions (expires_at);

create table public.access_requests (
  id             uuid primary key default gen_random_uuid(),
  business_name  text not null check (char_length(business_name) between 2 and 80),
  full_name      text not null check (char_length(full_name) between 2 and 80),
  email          text not null check (char_length(email) between 5 and 120),
  phone          text check (phone is null or char_length(phone) <= 20),
  note           text check (note is null or char_length(note) <= 500),
  status         text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at     timestamptz not null default now()
);
create index on public.access_requests (email, created_at desc);

create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  action      text not null,
  target      text,
  meta        jsonb,
  created_at  timestamptz not null default now()
);

-- ---------- Stores (approval + service period) --------------------------

create table public.stores (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references public.tenants(id) on delete cascade,
  name          text not null check (char_length(name) between 2 and 80),
  city          text check (city is null or char_length(city) <= 60),
  status        text not null default 'pending' check (status in ('pending','active','suspended','rejected')),
  period_days   int check (period_days is null or period_days between 1 and 3650),
  starts_at     timestamptz,
  expires_at    timestamptz,
  created_at    timestamptz not null default now(),
  unique (tenant_id, name),
  check (status <> 'active' or expires_at is not null)
);
create index on public.stores (tenant_id);
create index on public.stores (status);

-- ---------- Store data (protected by RLS) ------------------------------

create table public.products (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references public.tenants(id) on delete cascade,
  store_id          uuid not null references public.stores(id) on delete cascade,
  name              text not null check (char_length(name) between 1 and 80),
  unit              text not null default 'kg' check (char_length(unit) between 1 and 20),
  price             numeric(12,2) check (price is null or (price >= 0 and price < 100000000)),
  price_updated_at  timestamptz,
  created_at        timestamptz not null default now(),
  constraint products_store_name_key unique (store_id, name)
);
create index on public.products (tenant_id);
create index on public.products (store_id);

create table public.price_history (
  id          bigint generated always as identity primary key,
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  store_id    uuid not null references public.stores(id) on delete cascade,
  product_id  uuid not null references public.products(id) on delete cascade,
  price       numeric(12,2) not null,
  changed_at  timestamptz not null default now()
);
create index on public.price_history (store_id, changed_at desc);

create table public.customers (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  store_id    uuid not null references public.stores(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  phone       text not null check (phone ~ '^[1-9][0-9]{7,14}$'),
  tags        text[] not null default '{}' check (cardinality(tags) <= 10 and char_length(array_to_string(tags, ',')) <= 300),
  created_at  timestamptz not null default now(),
  constraint customers_store_phone_key unique (store_id, phone)
);
create index on public.customers (tenant_id);
create index on public.customers (store_id);

create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  store_id    uuid not null references public.stores(id) on delete cascade,
  body        text not null check (char_length(body) <= 4000),
  channel     text not null default 'manual' check (channel in ('manual','api')),
  created_at  timestamptz not null default now()
);
create index on public.messages (store_id, created_at desc);

create table public.message_recipients (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references public.tenants(id) on delete cascade,
  store_id      uuid not null references public.stores(id) on delete cascade,
  message_id    uuid not null references public.messages(id) on delete cascade,
  customer_name text not null,
  phone         text not null,
  status        text not null default 'pending' check (status in ('pending','sending','sent','failed')),
  error         text check (error is null or char_length(error) <= 300),
  sent_at       timestamptz
);
create index on public.message_recipients (store_id, message_id);
create index on public.message_recipients (message_id);

-- Per-store WhatsApp Cloud API connection. The token is stored ENCRYPTED (AES-256-GCM, key in APP_ENCRYPTION_KEY).
create table public.store_api_settings (
  store_id         uuid primary key references public.stores(id) on delete cascade,
  tenant_id        uuid not null references public.tenants(id) on delete cascade,
  phone_number_id  text not null check (phone_number_id ~ '^[0-9]{5,25}$'),
  token_enc        text not null check (char_length(token_enc) <= 4000),
  display_name     text check (display_name is null or char_length(display_name) <= 120),
  display_phone    text check (display_phone is null or char_length(display_phone) <= 40),
  template_name    text check (template_name is null or template_name ~ '^[a-z0-9_]{1,200}$'),
  template_lang    text not null default 'en' check (template_lang ~ '^[a-z]{2,3}(_[A-Z]{2})?$'),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index on public.store_api_settings (tenant_id);

-- Rate limits shared by every server instance (trusted server code only).
create table public.rate_limits (
  key           text primary key check (char_length(key) <= 200),
  hits          int not null default 0,
  window_start  timestamptz not null default now()
);
create index on public.rate_limits (window_start);

-- Alerts shown to the admin (security events and service-period reminders).
create table public.alerts (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  store_id    uuid references public.stores(id) on delete cascade,
  kind        text not null check (kind in ('new_login','lockout','password_changed','api_connected','api_disconnected','expiry','expired')),
  detail      text check (detail is null or char_length(detail) <= 300),
  dedupe_key  text check (dedupe_key is null or char_length(dedupe_key) <= 100),
  created_at  timestamptz not null default now(),
  read_at     timestamptz,
  unique (tenant_id, dedupe_key)
);
create index on public.alerts (tenant_id, created_at desc);

-- Devices a user has signed in from (to flag a login from somewhere new). Trusted server code only.
create table public.known_devices (
  user_id     uuid not null references public.users(id) on delete cascade,
  fp          text not null,
  ip          text check (ip is null or char_length(ip) <= 64),
  ua          text check (ua is null or char_length(ua) <= 200),
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  primary key (user_id, fp)
);

create index on public.audit_log (created_at desc);

-- ---------- Functions & triggers --------------------------------------

-- Tenant of the current transaction (set by the server from the validated session).
create or replace function public.app_tenant() returns uuid
language sql stable security definer set search_path = public as $$
  select t.id from public.tenants t
  where t.id = nullif(current_setting('app.tenant_id', true), '')::uuid and t.status = 'active'
$$;

-- Store of the current transaction: must belong to the tenant, be approved (active)
-- and still inside its service period. After expiry the data is simply unreachable.
create or replace function public.app_store() returns uuid
language sql stable security definer set search_path = public as $$
  select s.id
  from public.stores s join public.tenants t on t.id = s.tenant_id
  where s.id = nullif(current_setting('app.store_id', true), '')::uuid
    and s.tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid
    and s.status = 'active' and s.expires_at > now()
    and t.status = 'active'
$$;

create or replace function public.log_price_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.price is not null and new.price is distinct from old.price then
    new.price_updated_at := now();
    insert into public.price_history (tenant_id, store_id, product_id, price) values (new.tenant_id, new.store_id, new.id, new.price);
  end if;
  return new;
end $$;
create trigger trg_price_change before update of price on public.products
for each row execute function public.log_price_change();

create or replace function public.set_price_time() returns trigger
language plpgsql as $$
begin
  new.price_updated_at := case when new.price is not null then now() else null end;
  return new;
end $$;
create trigger trg_price_time before insert on public.products
for each row execute function public.set_price_time();

create or replace function public.log_price_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.price is not null then
    insert into public.price_history (tenant_id, store_id, product_id, price) values (new.tenant_id, new.store_id, new.id, new.price);
  end if;
  return new;
end $$;
create trigger trg_price_insert after insert on public.products
for each row execute function public.log_price_insert();

create or replace function public.lock_tenant_id() returns trigger
language plpgsql as $$
begin
  if new.tenant_id is distinct from old.tenant_id or new.store_id is distinct from old.store_id then
    raise exception 'tenant_id / store_id are immutable';
  end if;
  return new;
end $$;
create trigger lock_tenant_products  before update on public.products  for each row execute function public.lock_tenant_id();
create trigger lock_tenant_customers before update on public.customers for each row execute function public.lock_tenant_id();
create trigger lock_tenant_api       before update on public.store_api_settings for each row execute function public.lock_tenant_id();
create trigger lock_tenant_alerts    before update on public.alerts for each row execute function public.lock_tenant_id();

-- limits so a tenant cannot spam store requests
create or replace function public.limit_stores() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.stores where tenant_id = new.tenant_id and status = 'pending') >= 5 then
    raise exception 'too many pending stores';
  end if;
  if (select count(*) from public.stores where tenant_id = new.tenant_id) >= 100 then
    raise exception 'too many stores';
  end if;
  return new;
end $$;
create trigger trg_limit_stores before insert on public.stores for each row execute function public.limit_stores();

-- ---------- Low-privilege role used for every tenant query -------------

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'app_rls') then
    create role app_rls nologin noinherit nobypassrls;
  end if;
end $$;
grant app_rls to current_user;      -- lets the app run `SET LOCAL ROLE app_rls`

grant usage on schema public to app_rls;
grant select, insert, update, delete on public.products, public.customers to app_rls;
grant select on public.price_history to app_rls;
grant select, insert on public.messages to app_rls;
grant select, insert, update on public.message_recipients to app_rls;
grant select, insert on public.stores to app_rls;
grant select, insert, update, delete on public.store_api_settings to app_rls;
grant select, insert, update on public.alerts to app_rls;
grant execute on function public.app_tenant() to app_rls;
grant execute on function public.app_store() to app_rls;
-- app_rls gets NO access to users, sessions, tenants, access_requests, audit_log.

-- ---------- Row-Level Security -----------------------------------------
-- The table owner (trusted server code: login, owner panel) bypasses RLS;
-- app_rls (all admin queries) is always filtered.

alter table public.products           enable row level security;
alter table public.price_history      enable row level security;
alter table public.customers          enable row level security;
alter table public.messages           enable row level security;
alter table public.message_recipients enable row level security;
alter table public.stores             enable row level security;
alter table public.store_api_settings enable row level security;
alter table public.alerts             enable row level security;
alter table public.rate_limits        enable row level security;
alter table public.known_devices      enable row level security;

create policy products_all on public.products for all to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store())
  with check (tenant_id = public.app_tenant() and store_id = public.app_store());
create policy customers_all on public.customers for all to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store())
  with check (tenant_id = public.app_tenant() and store_id = public.app_store());
create policy api_settings_all on public.store_api_settings for all to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store())
  with check (tenant_id = public.app_tenant() and store_id = public.app_store());
create policy alerts_select on public.alerts for select to app_rls using (tenant_id = public.app_tenant());
create policy alerts_insert on public.alerts for insert to app_rls with check (tenant_id = public.app_tenant());
create policy alerts_update on public.alerts for update to app_rls
  using (tenant_id = public.app_tenant()) with check (tenant_id = public.app_tenant());
create policy price_history_select on public.price_history for select to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store());
create policy messages_select on public.messages for select to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store());
create policy messages_insert on public.messages for insert to app_rls
  with check (tenant_id = public.app_tenant() and store_id = public.app_store());
create policy recipients_select on public.message_recipients for select to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store());
create policy recipients_insert on public.message_recipients for insert to app_rls
  with check (tenant_id = public.app_tenant() and store_id = public.app_store());
create policy recipients_update on public.message_recipients for update to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store())
  with check (tenant_id = public.app_tenant() and store_id = public.app_store());

-- stores: an admin can LIST own stores and REQUEST a new one (always 'pending', no period).
-- Approval, period, suspension and deletion are owner-only (trusted server code).
create policy stores_select on public.stores for select to app_rls
  using (tenant_id = public.app_tenant());
create policy stores_insert on public.stores for insert to app_rls
  with check (tenant_id = public.app_tenant() and status = 'pending'
              and period_days is null and starts_at is null and expires_at is null);

-- Default-deny safety net for the trusted-only tables.
alter table public.users           enable row level security;
alter table public.sessions        enable row level security;
alter table public.tenants         enable row level security;
alter table public.access_requests enable row level security;
alter table public.audit_log       enable row level security;
