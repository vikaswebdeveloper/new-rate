-- Upgrade: store-wise data + owner approval + service period.
-- Run once on a database created from the ORIGINAL schema. (Fresh installs use database/schema.sql.)
-- Every existing tenant gets one ACTIVE store (named like the tenant) for 30 days so nothing breaks.

begin;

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

insert into public.stores (tenant_id, name, status, period_days, starts_at, expires_at)
select id, name, 'active', 30, now(), now() + interval '30 days' from public.tenants;

-- add store_id to every data table (backfilled from the tenant's first store)
alter table public.products           add column store_id uuid;
alter table public.customers          add column store_id uuid;
alter table public.messages           add column store_id uuid;
alter table public.message_recipients add column store_id uuid;
alter table public.price_history      add column store_id uuid;

update public.products           x set store_id = (select s.id from public.stores s where s.tenant_id = x.tenant_id order by s.created_at limit 1);
update public.customers          x set store_id = (select s.id from public.stores s where s.tenant_id = x.tenant_id order by s.created_at limit 1);
update public.messages           x set store_id = (select s.id from public.stores s where s.tenant_id = x.tenant_id order by s.created_at limit 1);
update public.message_recipients x set store_id = (select s.id from public.stores s where s.tenant_id = x.tenant_id order by s.created_at limit 1);
update public.price_history      x set store_id = (select s.id from public.stores s where s.tenant_id = x.tenant_id order by s.created_at limit 1);

alter table public.products           alter column store_id set not null;
alter table public.customers          alter column store_id set not null;
alter table public.messages           alter column store_id set not null;
alter table public.message_recipients alter column store_id set not null;
alter table public.price_history      alter column store_id set not null;

alter table public.products           add foreign key (store_id) references public.stores(id) on delete cascade;
alter table public.customers          add foreign key (store_id) references public.stores(id) on delete cascade;
alter table public.messages           add foreign key (store_id) references public.stores(id) on delete cascade;
alter table public.message_recipients add foreign key (store_id) references public.stores(id) on delete cascade;
alter table public.price_history      add foreign key (store_id) references public.stores(id) on delete cascade;

create index on public.products (store_id);
create index on public.customers (store_id);
create index on public.messages (store_id, created_at desc);
create index on public.message_recipients (store_id, message_id);
create index on public.price_history (store_id, changed_at desc);

-- uniqueness is now per store
alter table public.products  drop constraint if exists products_tenant_id_name_key;
alter table public.customers drop constraint if exists customers_tenant_id_phone_key;
alter table public.products  add constraint products_store_name_key unique (store_id, name);
alter table public.customers add constraint customers_store_phone_key unique (store_id, phone);

-- ---------- functions -----------------------------------------------------

-- The store of the current transaction, ONLY if it belongs to the current tenant,
-- is approved (active) and its service period has not ended.
create or replace function public.app_store() returns uuid
language sql stable security definer set search_path = public as $$
  select s.id
  from public.stores s join public.tenants t on t.id = s.tenant_id
  where s.id = nullif(current_setting('app.store_id', true), '')::uuid
    and s.tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid
    and s.status = 'active' and s.expires_at > now()
    and t.status = 'active'
$$;
grant execute on function public.app_store() to app_rls;

create or replace function public.log_price_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.price is not null and new.price is distinct from old.price then
    new.price_updated_at := now();
    insert into public.price_history (tenant_id, store_id, product_id, price) values (new.tenant_id, new.store_id, new.id, new.price);
  end if;
  return new;
end $$;

create or replace function public.log_price_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.price is not null then
    insert into public.price_history (tenant_id, store_id, product_id, price) values (new.tenant_id, new.store_id, new.id, new.price);
  end if;
  return new;
end $$;

create or replace function public.lock_tenant_id() returns trigger
language plpgsql as $$
begin
  if new.tenant_id is distinct from old.tenant_id or new.store_id is distinct from old.store_id then
    raise exception 'tenant_id / store_id are immutable';
  end if;
  return new;
end $$;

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

-- ---------- RLS: tenant AND store, store must be approved + in period -----

drop policy if exists products_all on public.products;
drop policy if exists customers_all on public.customers;
drop policy if exists price_history_select on public.price_history;
drop policy if exists messages_select on public.messages;
drop policy if exists messages_insert on public.messages;
drop policy if exists recipients_select on public.message_recipients;
drop policy if exists recipients_insert on public.message_recipients;
drop policy if exists recipients_update on public.message_recipients;

create policy products_all on public.products for all to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store())
  with check (tenant_id = public.app_tenant() and store_id = public.app_store());
create policy customers_all on public.customers for all to app_rls
  using (tenant_id = public.app_tenant() and store_id = public.app_store())
  with check (tenant_id = public.app_tenant() and store_id = public.app_store());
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
alter table public.stores enable row level security;
create policy stores_select on public.stores for select to app_rls
  using (tenant_id = public.app_tenant());
create policy stores_insert on public.stores for insert to app_rls
  with check (tenant_id = public.app_tenant() and status = 'pending'
              and period_days is null and starts_at is null and expires_at is null);
grant select, insert on public.stores to app_rls;

commit;
