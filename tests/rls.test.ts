/**
 * Tenant/store isolation, checked against the REAL schema (database/schema.sql) on an in-memory PostgreSQL (PGlite).
 * Free, needs no Neon account, and runs in CI. If any of these fail, one admin could reach another admin's data.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";

let db: PGlite;
const q = async (s: string, p?: unknown[]) => (await db.query(s, p)).rows as Record<string, any>[];

/** Runs fn exactly like the app does for an admin: low-privilege role + tenant/store set for this transaction. */
async function as<T>(tenant: string | null, store: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec("set local role app_rls");
    await db.query("select set_config('app.tenant_id',$1,true)", [tenant ?? ""]);
    await db.query("select set_config('app.store_id',$1,true)", [store ?? ""]);
    const r = await fn();
    await db.exec("commit");
    return r;
  } catch (e) { await db.exec("rollback"); throw e; }
}
const rejects = async (p: Promise<unknown>) => { let err: unknown; try { await p; } catch (e) { err = e; } expect(err).toBeTruthy(); };

let A: string, B: string, A1: string, A2: string, Apend: string, Aexp: string, Asus: string, B1: string;

const mkStore = async (t: string, name: string, status: string, days: number | null) =>
  (await q(
    `insert into stores(tenant_id,name,status,period_days,starts_at,expires_at)
     values ($1,$2,$3::text,$4::int, case when $3::text='active' then now() end, case when $3::text='active' then now() + make_interval(days => $4::int) end) returning id`,
    [t, name, status, days]))[0].id as string;

beforeAll(async () => {
  db = new PGlite();
  // PGlite runs as superuser: use a normal owner role like Neon's default, so the schema is created the way it is in production
  await db.exec("create role neondb_owner login createrole; grant all on schema public to neondb_owner; set role neondb_owner;");
  await db.exec(fs.readFileSync(path.join(__dirname, "../database/schema.sql"), "utf8"));
  A = (await q("insert into tenants(name) values ('Shop A') returning id"))[0].id;
  B = (await q("insert into tenants(name) values ('Shop B') returning id"))[0].id;
  A1 = await mkStore(A, "A Main", "active", 30);
  A2 = await mkStore(A, "A Second", "active", 30);
  Apend = await mkStore(A, "A Pending", "pending", null);
  Aexp = (await q("insert into stores(tenant_id,name,status,period_days,starts_at,expires_at) values ($1,'A Old','active',30, now()-interval '40 days', now()-interval '10 days') returning id", [A]))[0].id;
  Asus = await mkStore(A, "A Suspended", "suspended", null);
  B1 = await mkStore(B, "B Main", "active", 30);
  await as(A, A1, () => q("insert into products(tenant_id,store_id,name,unit,price) values ($1,$2,'Rice','kg',52)", [A, A1]));
  await as(A, A2, () => q("insert into products(tenant_id,store_id,name,unit,price) values ($1,$2,'Rice','kg',60)", [A, A2]));
  await as(B, B1, () => q("insert into customers(tenant_id,store_id,name,phone,tags) values ($1,$2,'Ram','919876543210','{VIP}')", [B, B1]));
});

describe("data isolation", () => {
  it("each store sees only its own rows", async () => {
    expect((await as(A, A1, () => q("select price from products"))).map((r) => +r.price)).toEqual([52]);
    expect((await as(A, A2, () => q("select price from products"))).map((r) => +r.price)).toEqual([60]);
  });
  it("another tenant sees nothing, even when it names the other store", async () => {
    expect(await as(A, A1, () => q("select * from customers"))).toHaveLength(0);
    expect(await as(A, B1, () => q("select * from customers"))).toHaveLength(0);
  });
  it("cannot write into another tenant or store, or move a row", async () => {
    await rejects(as(A, B1, () => q("insert into products(tenant_id,store_id,name) values ($1,$2,'x')", [A, B1])));
    await rejects(as(A, A1, () => q("insert into products(tenant_id,store_id,name) values ($1,$2,'x')", [B, A1])));
    await rejects(as(A, A1, () => q("update products set store_id=$1", [A2])));
  });
  it("price changes are logged in the same store", async () => {
    expect((await as(A, A1, () => q("select store_id from price_history")))[0].store_id).toBe(A1);
    await as(A, A1, () => q("update products set price=55"));
    expect(await as(A, A1, () => q("select * from price_history"))).toHaveLength(2);
    expect(await as(A, A2, () => q("select * from price_history"))).toHaveLength(1);
  });
  it("no store selected means no data", async () => {
    expect(await as(A, null, () => q("select * from products"))).toHaveLength(0);
  });
});

describe("approval and service period", () => {
  it("pending, suspended and expired stores are unreachable and read-only-blocked", async () => {
    expect(await as(A, Apend, () => q("select * from products"))).toHaveLength(0);
    await rejects(as(A, Apend, () => q("insert into products(tenant_id,store_id,name) values ($1,$2,'x')", [A, Apend])));
    expect(await as(A, Asus, () => q("select * from products"))).toHaveLength(0);
    await q("insert into products(tenant_id,store_id,name,price) values ($1,$2,'Old',1)", [A, Aexp]);
    expect(await as(A, Aexp, () => q("select * from products"))).toHaveLength(0);
    await rejects(as(A, Aexp, () => q("insert into products(tenant_id,store_id,name) values ($1,$2,'y')", [A, Aexp])));
  });
  it("renewing brings the data back; a suspended tenant blocks every store", async () => {
    await q("update stores set expires_at = now() + interval '10 days' where id=$1", [Aexp]);
    expect(await as(A, Aexp, () => q("select * from products"))).toHaveLength(1);
    await q("update tenants set status='suspended' where id=$1", [A]);
    expect(await as(A, A1, () => q("select * from products"))).toHaveLength(0);
    await q("update tenants set status='active' where id=$1", [A]);
    expect(await as(A, A1, () => q("select * from products"))).toHaveLength(1);
  });
  it("an admin cannot approve, extend, delete or fake a store", async () => {
    await rejects(as(A, null, () => q("update stores set status='active', expires_at=now()+interval '99 days' where id=$1", [Apend])));
    await as(A, null, () => q("delete from stores where id=$1", [Apend]).catch(() => undefined)).catch(() => undefined);
    expect(await q("select 1 from stores where id=$1", [Apend])).toHaveLength(1);
    await rejects(as(A, null, () => q("insert into stores(tenant_id,name,status,expires_at) values ($1,'Sneaky','active', now()+interval '999 days')", [A])));
    await rejects(as(A, null, () => q("insert into stores(tenant_id,name,period_days) values ($1,'Sneaky2',999)", [A])));
    await rejects(as(A, null, () => q("insert into stores(tenant_id,name) values ($1,'Evil')", [B])));
  });
  it("can request a store (always pending) but only a few at a time", async () => {
    await as(A, null, () => q("insert into stores(tenant_id,name) values ($1,'New One')", [A]));
    expect((await q("select status from stores where name='New One'"))[0].status).toBe("pending");
    for (let i = 0; i < 5; i++) await as(B, null, () => q("insert into stores(tenant_id,name) values ($1,$2)", [B, "P" + i]));
    await rejects(as(B, null, () => q("insert into stores(tenant_id,name) values ($1,'P6')", [B])));
  });
});

describe("trusted tables are closed to admins", () => {
  it.each(["users", "tenants", "sessions", "audit_log", "access_requests", "rate_limits", "known_devices"])("%s is not readable", async (t) => {
    await rejects(as(A, A1, () => q(`select * from ${t}`)));
  });
  it("price history cannot be written directly", async () => {
    await rejects(as(A, A1, () => q("insert into price_history(tenant_id,store_id,product_id,price) select tenant_id,store_id,id,1 from products")));
  });
  it("only one owner can exist", async () => {
    await q("insert into users(email,password_hash,role,full_name) values ('o@x.com','h','owner','Owner')");
    await rejects(q("insert into users(email,password_hash,role,full_name) values ('o2@x.com','h','owner','O2')"));
  });
});

describe("WhatsApp API settings", () => {
  it("are private to the store and tenant", async () => {
    await as(A, A1, () => q("insert into store_api_settings(store_id,tenant_id,phone_number_id,token_enc) values ($1,$2,'12345678','v1.x.y.z')", [A1, A]));
    expect(await as(A, A1, () => q("select * from store_api_settings"))).toHaveLength(1);
    expect(await as(A, A2, () => q("select * from store_api_settings"))).toHaveLength(0); // same tenant, other store
    expect(await as(B, B1, () => q("select * from store_api_settings"))).toHaveLength(0); // other tenant
    await rejects(as(B, B1, () => q("insert into store_api_settings(store_id,tenant_id,phone_number_id,token_enc) values ($1,$2,'12345678','x')", [A1, A])));
    await rejects(as(A, A1, () => q("update store_api_settings set store_id=$1", [A2])));
  });
  it("rejects malformed ids and templates", async () => {
    await rejects(as(A, A2, () => q("insert into store_api_settings(store_id,tenant_id,phone_number_id,token_enc) values ($1,$2,'not-digits','x')", [A2, A])));
    await rejects(as(A, A2, () => q("insert into store_api_settings(store_id,tenant_id,phone_number_id,token_enc,template_name) values ($1,$2,'12345678','x','Bad Name!')", [A2, A])));
  });
});

describe("alerts", () => {
  it("each admin sees and marks only their own alerts", async () => {
    await q("insert into alerts(tenant_id,kind,detail) values ($1,'new_login','Edge on Windows'), ($2,'lockout','x')", [A, B]);
    expect((await as(A, null, () => q("select kind from alerts"))).map((r) => r.kind)).toEqual(["new_login"]);
    expect(await as(B, null, () => q("update alerts set read_at = now() where read_at is null returning id"))).toHaveLength(1);
    expect((await q("select count(*)::int n from alerts where tenant_id=$1 and read_at is null", [A]))[0].n).toBe(1); // A's alert untouched
  });
  it("cannot create an alert for someone else, or move one", async () => {
    await rejects(as(A, null, () => q("insert into alerts(tenant_id,kind) values ($1,'lockout')", [B])));
    await rejects(as(A, null, () => q("update alerts set tenant_id=$1", [B])));
  });
  it("a reminder is raised once per key", async () => {
    await q("insert into alerts(tenant_id,kind,dedupe_key) values ($1,'expiry','expiry:s:7:2026-12-01')", [A]);
    await q("insert into alerts(tenant_id,kind,dedupe_key) values ($1,'expiry','expiry:s:7:2026-12-01') on conflict (tenant_id, dedupe_key) do nothing", [A]);
    expect((await q("select count(*)::int n from alerts where dedupe_key='expiry:s:7:2026-12-01'"))[0].n).toBe(1);
  });
  it("only known alert kinds are allowed", async () => {
    await rejects(q("insert into alerts(tenant_id,kind) values ($1,'made_up')", [A]));
  });
});

describe("customer tags and delivery status", () => {
  it("tags are stored per customer and capped", async () => {
    expect((await as(B, B1, () => q("select tags from customers")))[0].tags).toEqual(["VIP"]);
    await rejects(as(B, B1, () => q("update customers set tags = array_fill('t'::text, array[11])")));
  });
  it("a recipient moves pending -> sending -> sent/failed, nothing else", async () => {
    const m = (await as(A, A1, () => q("insert into messages(tenant_id,store_id,body,channel) values ($1,$2,'hi','api') returning id", [A, A1])))[0].id;
    const r = (await as(A, A1, () => q("insert into message_recipients(tenant_id,store_id,message_id,customer_name,phone) values ($1,$2,$3,'n','919876543210') returning id", [A, A1, m])))[0].id;
    for (const st of ["sending", "sent", "failed"]) await as(A, A1, () => q("update message_recipients set status=$2 where id=$1", [r, st]));
    await rejects(as(A, A1, () => q("update message_recipients set status='lost' where id=$1", [r])));
    await rejects(as(A, A1, () => q("insert into messages(tenant_id,store_id,body,channel) values ($1,$2,'x','sms')", [A, A1])));
  });
});

describe("double-send guard", () => {
  it("a pending recipient can be claimed exactly once, and only by its own store", async () => {
    const m = (await as(A, A2, () => q("insert into messages(tenant_id,store_id,body,channel) values ($1,$2,'hi','api') returning id", [A, A2])))[0].id;
    const r = (await as(A, A2, () => q("insert into message_recipients(tenant_id,store_id,message_id,customer_name,phone) values ($1,$2,$3,'n','919876543211') returning id", [A, A2, m])))[0].id;
    const claim = (t: string, st: string) => as(t, st, () => q("update message_recipients set status='sending' where id = any($1::uuid[]) and message_id = $2 and status = 'pending' returning id", [[r], m]));
    expect(await claim(B, B1)).toHaveLength(0); // another tenant cannot touch it
    expect(await claim(A, A2)).toHaveLength(1); // first claim wins
    expect(await claim(A, A2)).toHaveLength(0); // a repeat or an overlapping request gets nothing, so nothing is sent twice
  });
});

describe("cascade deletes", () => {
  it("deleting a store removes its data, deleting a tenant removes everything", async () => {
    await q("delete from stores where id=$1", [A1]);
    expect(await q("select * from products where store_id=$1", [A1])).toHaveLength(0);
    expect(await q("select * from store_api_settings where store_id=$1", [A1])).toHaveLength(0);
    await q("delete from tenants where id=$1", [B]);
    expect(await q("select * from customers where tenant_id=$1", [B])).toHaveLength(0);
    expect(await q("select * from alerts where tenant_id=$1", [B])).toHaveLength(0);
  });
});
