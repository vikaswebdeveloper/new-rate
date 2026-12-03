-- Upgrade: DB-backed rate limits, security alerts + expiry reminders, new-device detection, customer tags,
-- a "sending" delivery status (batched API sends) and a few indexes.
-- Run once on a database that already has 001_stores and 002_whatsapp_api. Fresh installs use database/schema.sql.

begin;

-- 1. Rate limits: shared by every server instance (an in-memory counter is per-instance on serverless hosting).
--    Trusted server code only: RLS on, no policies, no grants to app_rls.
create table public.rate_limits (
  key           text primary key check (char_length(key) <= 200),
  hits          int not null default 0,
  window_start  timestamptz not null default now()
);
create index on public.rate_limits (window_start);
alter table public.rate_limits enable row level security;

-- 2. Alerts shown to the admin (security events and service-period reminders).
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
create trigger lock_tenant_alerts before update on public.alerts for each row execute function public.lock_tenant_id();
alter table public.alerts enable row level security;
grant select, insert, update on public.alerts to app_rls;
create policy alerts_select on public.alerts for select to app_rls using (tenant_id = public.app_tenant());
create policy alerts_insert on public.alerts for insert to app_rls with check (tenant_id = public.app_tenant());
create policy alerts_update on public.alerts for update to app_rls
  using (tenant_id = public.app_tenant()) with check (tenant_id = public.app_tenant());

-- 3. Devices a user has signed in from (to flag a login from somewhere new). Trusted server code only.
create table public.known_devices (
  user_id     uuid not null references public.users(id) on delete cascade,
  fp          text not null,
  ip          text check (ip is null or char_length(ip) <= 64),
  ua          text check (ua is null or char_length(ua) <= 200),
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  primary key (user_id, fp)
);
alter table public.known_devices enable row level security;

-- 4. Customer tags / groups (e.g. Wholesale, Retail)
alter table public.customers add column tags text[] not null default '{}'
  check (cardinality(tags) <= 10 and char_length(array_to_string(tags, ',')) <= 300);

-- 5. A recipient being sent right now (stops a double send when two requests overlap)
alter table public.message_recipients drop constraint message_recipients_status_check;
alter table public.message_recipients add constraint message_recipients_status_check
  check (status in ('pending','sending','sent','failed'));

-- 6. Indexes
create index on public.message_recipients (message_id);
create index on public.audit_log (created_at desc);

commit;
