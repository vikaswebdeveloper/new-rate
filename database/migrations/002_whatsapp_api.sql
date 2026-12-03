-- Upgrade: per-store WhatsApp Cloud API connection (+ delivery status "failed").
-- Run once on a database that already has 001_stores. Fresh installs use database/schema.sql.
-- The access token is stored ENCRYPTED (AES-256-GCM, key = APP_ENCRYPTION_KEY, server only).

begin;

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

create trigger lock_tenant_api before update on public.store_api_settings
  for each row execute function public.lock_tenant_id();

alter table public.store_api_settings enable row level security;
grant select, insert, update, delete on public.store_api_settings to app_rls;
create policy api_settings_all on public.store_api_settings for all to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store())
  with check (tenant_id = public.app_tenant() and store_id = public.app_store());

alter table public.messages add column channel text not null default 'manual' check (channel in ('manual','api'));
alter table public.message_recipients add column error text check (error is null or char_length(error) <= 300);
alter table public.message_recipients drop constraint message_recipients_status_check;
alter table public.message_recipients add constraint message_recipients_status_check check (status in ('pending','sent','failed'));

commit;
