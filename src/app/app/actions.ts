"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { actionAdmin } from "@/lib/auth";
import { tenantTx } from "@/lib/db";
import { actionStore, toStore, STORE_COOKIE } from "@/lib/store";
import { productSchema, customerSchema, storeSchema, normalizePhone, uuid, parseTags } from "@/lib/validators";
import { buildMessage } from "@/lib/message";
import { encryptSecret, decryptSecret, encryptionReady } from "@/lib/secret";
import { verifyCredentials, sendText, sendTemplate } from "@/lib/whatsapp";
import { rateLimit } from "@/lib/ratelimit";
import { parseCustomerCsv } from "@/lib/csv";
import { raiseAlert } from "@/lib/alerts";

type Err = "invalid" | "dup" | "limit" | "failed" | "forbidden";
export type Result = { ok: true; message?: string } | { ok: false; error: Err };
const fail = (error: Err): Result => ({ ok: false, error });

/** Authorised admin + their currently selected, approved, in-period store (re-checked on every call). */
async function ctx() {
  try { return await actionStore(); } catch { return null; }
}
const errOf = (e: unknown): Err => ((e as { code?: string })?.code === "23505" ? "dup" : "failed");

/* -------------------------------- stores -------------------------------- */

export async function addStore(fd: FormData): Promise<Result> {
  let s;
  try { s = await actionAdmin(); } catch { return fail("forbidden"); }
  const p = storeSchema.safeParse({ name: fd.get("name"), city: fd.get("city") ?? "" });
  if (!p.success) return fail("invalid");
  try {
    // RLS only allows a PENDING store with no period: an admin can never approve their own store.
    await tenantTx(s.tenant.id, null, (db) =>
      db.q("insert into stores (tenant_id, name, city) values ($1, $2, $3)", [s.tenant.id, p.data.name, p.data.city || null]));
  } catch (e) {
    if ((e as { message?: string }).message?.includes("too many")) return fail("limit");
    return fail(errOf(e));
  }
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function selectStore(id: string): Promise<Result> {
  let s;
  try { s = await actionAdmin(); } catch { return fail("forbidden"); }
  if (!uuid.safeParse(id).success) return fail("invalid");
  const stores = s.stores.map(toStore); // only the admin's own, approved, in-period stores can be chosen
  if (!stores.some((x) => x.id === id && x.state === "active")) return fail("forbidden");
  (await cookies()).set(STORE_COOKIE, id, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/app", "layout");
  return { ok: true };
}

/* ------------------------------- products ------------------------------ */

export async function addProduct(fd: FormData): Promise<Result> {
  const c = await ctx(); if (!c) return fail("forbidden");
  const p = productSchema.safeParse({ name: fd.get("name"), unit: fd.get("unit"), price: fd.get("price") ?? "" });
  if (!p.success) return fail("invalid");
  const price = p.data.price === "" || p.data.price === undefined ? null : p.data.price;
  try {
    await tenantTx(c.s.tenant.id, c.store.id, (db) =>
      db.q("insert into products (tenant_id, store_id, name, unit, price) values ($1, $2, $3, $4, $5)", [c.s.tenant.id, c.store.id, p.data.name, p.data.unit, price]));
  } catch (e) { return fail(errOf(e)); }
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function updateProduct(id: string, fd: FormData): Promise<Result> {
  const c = await ctx(); if (!c) return fail("forbidden");
  const p = productSchema.safeParse({ name: fd.get("name"), unit: fd.get("unit"), price: fd.get("price") ?? "" });
  if (!uuid.safeParse(id).success || !p.success) return fail("invalid");
  const price = p.data.price === "" || p.data.price === undefined ? null : p.data.price;
  try {
    // price changes are recorded in the price history by a database trigger
    await tenantTx(c.s.tenant.id, c.store.id, (db) => db.q("update products set name = $2, unit = $3, price = $4 where id = $1", [id, p.data.name, p.data.unit, price]));
  } catch (e) { return fail(errOf(e)); }
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<Result> {
  const c = await ctx(); if (!c) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");
  try { await tenantTx(c.s.tenant.id, c.store.id, (db) => db.q("delete from products where id = $1", [id])); } catch { return fail("failed"); }
  revalidatePath("/app", "layout");
  return { ok: true };
}

const pricesSchema = z.array(z.object({ id: uuid, price: z.number().min(0).max(99999999) })).max(1000);

export async function savePrices(entries: { id: string; price: number }[]): Promise<Result> {
  const c = await ctx(); if (!c) return fail("forbidden");
  const p = pricesSchema.safeParse(entries);
  if (!p.success) return fail("invalid");
  try {
    await tenantTx(c.s.tenant.id, c.store.id, async (db) => {
      // A DB trigger records history and the update time only when the price really changes.
      for (const e of p.data) await db.q("update products set price = $2 where id = $1", [e.id, e.price]);
    });
  } catch { return fail("failed"); }
  revalidatePath("/app", "layout");
  return { ok: true };
}

/* ------------------------------- customers ----------------------------- */

export async function addCustomer(fd: FormData): Promise<Result> {
  const c = await ctx(); if (!c) return fail("forbidden");
  const p = customerSchema.safeParse({ name: fd.get("name"), phone: fd.get("phone") });
  if (!p.success) return fail("invalid");
  try {
    await tenantTx(c.s.tenant.id, c.store.id, (db) =>
      db.q("insert into customers (tenant_id, store_id, name, phone, tags) values ($1, $2, $3, $4, $5::text[])", [c.s.tenant.id, c.store.id, p.data.name, p.data.phone, parseTags(fd.get("tags"))]));
  } catch (e) { return fail(errOf(e)); }
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function updateCustomer(id: string, fd: FormData): Promise<Result> {
  const c = await ctx(); if (!c) return fail("forbidden");
  const p = customerSchema.safeParse({ name: fd.get("name"), phone: fd.get("phone") });
  if (!uuid.safeParse(id).success || !p.success) return fail("invalid");
  try {
    await tenantTx(c.s.tenant.id, c.store.id, (db) => db.q("update customers set name = $2, phone = $3, tags = $4::text[] where id = $1", [id, p.data.name, p.data.phone, parseTags(fd.get("tags"))]));
  } catch (e) { return fail(errOf(e)); }
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function deleteCustomer(id: string): Promise<Result> {
  const c = await ctx(); if (!c) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");
  try { await tenantTx(c.s.tenant.id, c.store.id, (db) => db.q("delete from customers where id = $1", [id])); } catch { return fail("failed"); }
  revalidatePath("/app", "layout");
  return { ok: true };
}

/** CSV text: "name,phone" per line (header optional). */
export async function importCustomers(csv: string): Promise<Result & { imported?: number; skipped?: number }> {
  const c = await ctx(); if (!c) return fail("forbidden");
  if (typeof csv !== "string" || csv.length > 200_000) return fail("invalid");
  const { rows, skipped } = parseCustomerCsv(csv);
  if (rows.size === 0) return { ok: true, imported: 0, skipped };
  try {
    await tenantTx(c.s.tenant.id, c.store.id, (db) =>
      db.q(
        `insert into customers (tenant_id, store_id, name, phone, tags)
         select $1, $2, n, p, case when g = '' then '{}'::text[] else string_to_array(g, '|') end
           from unnest($3::text[], $4::text[], $5::text[]) as t(n, p, g)
         on conflict (store_id, phone) do update set tags = excluded.tags where excluded.tags <> '{}'`,
        [c.s.tenant.id, c.store.id, [...rows.values()].map((r) => r.name), [...rows.keys()], [...rows.values()].map((r) => r.tags.join("|"))],
      ));
  } catch { return fail("failed"); }
  revalidatePath("/app", "layout");
  return { ok: true, imported: rows.size, skipped };
}

/* -------------------------------- sending ------------------------------ */

export type ApiState = "no_key" | "forbidden" | "invalid" | "failed" | "not_connected" | "empty" | "too_many" | "limited";
export type ConnectResult = { ok: true; name: string; phone: string } | { ok: false; error: ApiState | "meta"; detail?: string };
const connectSchema = z.object({
  phoneNumberId: z.string().trim().regex(/^[0-9]{5,25}$/),
  token: z.string().trim().min(20).max(1000).regex(/^[A-Za-z0-9._\-|]+$/),
  templateName: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{1,200}$/).optional().or(z.literal("")),
  templateLang: z.string().trim().regex(/^[a-z]{2,3}(_[A-Z]{2})?$/).default("en"),
});

/** Saves the store's WhatsApp Cloud API credentials, but only after Meta confirms they work. The token is stored encrypted. */
export async function connectApi(fd: FormData): Promise<ConnectResult> {
  const c = await ctx(); if (!c) return { ok: false, error: "forbidden" };
  if (!encryptionReady()) return { ok: false, error: "no_key" };
  if (!(await rateLimit(`apiconnect:${c.s.tenant.id}`, 10, 10 * 60 * 1000))) return { ok: false, error: "limited" };
  const p = connectSchema.safeParse({
    phoneNumberId: fd.get("phoneNumberId"), token: fd.get("token"),
    templateName: fd.get("templateName") ?? "", templateLang: fd.get("templateLang") || "en",
  });
  if (!p.success) return { ok: false, error: "invalid" };
  const v = await verifyCredentials(p.data.phoneNumberId, p.data.token);
  if (!v.ok) return { ok: false, error: "meta", detail: v.error };
  try {
    const enc = encryptSecret(p.data.token);
    await tenantTx(c.s.tenant.id, c.store.id, (db) =>
      db.q(
        `insert into store_api_settings (store_id, tenant_id, phone_number_id, token_enc, display_name, display_phone, template_name, template_lang)
         values ($1, $2, $3, $4, $5, $6, $7, $8)
         on conflict (store_id) do update set phone_number_id = excluded.phone_number_id, token_enc = excluded.token_enc,
           display_name = excluded.display_name, display_phone = excluded.display_phone,
           template_name = excluded.template_name, template_lang = excluded.template_lang, updated_at = now()`,
        [c.store.id, c.s.tenant.id, p.data.phoneNumberId, enc, v.name || null, v.phone || null, p.data.templateName || null, p.data.templateLang],
      ));
  } catch { return { ok: false, error: "failed" }; }
  await raiseAlert({ kind: "api_connected", tenantId: c.s.tenant.id, userId: c.s.userId, storeId: c.store.id, detail: `${c.store.name} · ${v.phone || p.data.phoneNumberId}` });
  revalidatePath("/app/send");
  return { ok: true, name: v.name, phone: v.phone };
}

export async function disconnectApi(): Promise<Result> {
  const c = await ctx(); if (!c) return fail("forbidden");
  try { await tenantTx(c.s.tenant.id, c.store.id, (db) => db.q("delete from store_api_settings where store_id = $1", [c.store.id])); }
  catch { return fail("failed"); }
  await raiseAlert({ kind: "api_disconnected", tenantId: c.s.tenant.id, userId: c.s.userId, storeId: c.store.id, detail: c.store.name });
  revalidatePath("/app/send");
  return { ok: true };
}

const MAX_API_RECIPIENTS = 1000;
const BATCH = 20;

export type StartResult = { ok: true; messageId: string; total: number; recipientIds: string[]; batch: number } | { ok: false; error: ApiState };

/** Step 1 of an API send: validates, writes the message + its recipients as "pending" and returns the ids to send in batches. */
export async function startApiSend(customerIds: string[], productIds: string[]): Promise<StartResult> {
  const c = await ctx(); if (!c) return { ok: false, error: "forbidden" };
  const ids = z.object({ c: z.array(uuid).min(1).max(MAX_API_RECIPIENTS), p: z.array(uuid).min(1).max(500) }).safeParse({ c: customerIds, p: productIds });
  if (!ids.success) return { ok: false, error: customerIds.length > MAX_API_RECIPIENTS ? "too_many" : "invalid" };
  if (!(await rateLimit(`apisend:${c.store.id}`, 20, 10 * 60 * 1000))) return { ok: false, error: "limited" };

  try {
    return await tenantTx(c.s.tenant.id, c.store.id, async (db) => {
      const [cfg] = await db.q<{ n: string }>("select count(*) as n from store_api_settings where store_id = $1", [c.store.id]);
      if (Number(cfg.n) === 0) return { ok: false as const, error: "not_connected" as const };
      // Re-read from the DB under RLS: client-supplied ids cannot reach other tenants/stores or fake prices.
      const products = await db.q<{ name: string; unit: string; price: string }>(
        "select name, unit, price from products where id = any($1::uuid[]) and price is not null order by name", [ids.data.p]);
      const customers = await db.q<{ name: string; phone: string }>(
        "select name, phone from customers where id = any($1::uuid[]) order by name", [ids.data.c]);
      if (!products.length || !customers.length) return { ok: false as const, error: "empty" as const };
      const body = buildMessage(products.map((x) => ({ name: x.name, unit: x.unit, price: Number(x.price) })), c.store.name);
      const [msg] = await db.q<{ id: string }>("insert into messages (tenant_id, store_id, body, channel) values ($1, $2, $3, 'api') returning id", [c.s.tenant.id, c.store.id, body]);
      const rec = await db.q<{ id: string }>(
        `insert into message_recipients (tenant_id, store_id, message_id, customer_name, phone)
         select $1, $2, $3, n, p from unnest($4::text[], $5::text[]) as t(n, p) returning id`,
        [c.s.tenant.id, c.store.id, msg.id, customers.map((x) => x.name), customers.map((x) => x.phone)]);
      return { ok: true as const, messageId: msg.id, total: rec.length, recipientIds: rec.map((r) => r.id), batch: BATCH };
    });
  } catch { return { ok: false, error: "failed" }; }
}

export type BatchResult = { ok: true; sent: number; failed: number; firstError?: string } | { ok: false; error: ApiState };

/** Step 2: sends ONE batch (max 20) of a message created by startApiSend. Each recipient is claimed first, so it can never be sent twice. */
export async function sendApiBatch(messageId: string, recipientIds: string[]): Promise<BatchResult> {
  const c = await ctx(); if (!c) return { ok: false, error: "forbidden" };
  const ids = z.object({ m: uuid, r: z.array(uuid).min(1).max(BATCH) }).safeParse({ m: messageId, r: recipientIds });
  if (!ids.success) return { ok: false, error: "invalid" };
  if (!(await rateLimit(`apibatch:${c.store.id}`, 400, 10 * 60 * 1000))) return { ok: false, error: "limited" };

  let prep;
  try {
    prep = await tenantTx(c.s.tenant.id, c.store.id, async (db) => {
      const [cfg] = await db.q<{ phone_number_id: string; token_enc: string; template_name: string | null; template_lang: string }>(
        "select phone_number_id, token_enc, template_name, template_lang from store_api_settings where store_id = $1", [c.store.id]);
      if (!cfg) return { ok: false as const, error: "not_connected" as const };
      const [msg] = await db.q<{ body: string }>("select body from messages where id = $1 and channel = 'api'", [ids.data.m]);
      if (!msg) return { ok: false as const, error: "invalid" as const };
      // claim: only still-pending recipients of THIS message (RLS also pins them to this tenant and store)
      const rec = await db.q<{ id: string; phone: string }>(
        "update message_recipients set status = 'sending' where id = any($1::uuid[]) and message_id = $2 and status = 'pending' returning id, phone",
        [ids.data.r, ids.data.m]);
      return { ok: true as const, cfg, body: msg.body, rec };
    });
  } catch { return { ok: false, error: "failed" }; }
  if (!prep.ok) return { ok: false, error: prep.error };
  if (!prep.rec.length) return { ok: true, sent: 0, failed: 0 };

  let token: string;
  try { token = decryptSecret(prep.cfg.token_enc); } catch { return { ok: false, error: "no_key" }; }
  const { phone_number_id: pid, template_name: tpl, template_lang: lang } = prep.cfg;
  const results: { id: string; ok: boolean; error: string | null }[] = new Array(prep.rec.length);
  let next = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (next < prep.rec.length) {
      const i = next++;
      const r = prep.rec[i];
      const out = tpl ? await sendTemplate(pid, token, r.phone, tpl, lang, prep.body) : await sendText(pid, token, r.phone, prep.body);
      results[i] = { id: r.id, ok: out.ok, error: out.ok ? null : out.error };
    }
  }));

  try {
    await tenantTx(c.s.tenant.id, c.store.id, (db) =>
      db.q(
        `update message_recipients m set status = case when t.ok then 'sent' else 'failed' end, error = t.err,
                sent_at = case when t.ok then now() end
           from unnest($1::uuid[], $2::bool[], $3::text[]) as t(id, ok, err) where m.id = t.id`,
        [results.map((r) => r.id), results.map((r) => r.ok), results.map((r) => r.error)]));
  } catch { /* the messages were already sent; History may show them as "sending" */ }
  const failed = results.filter((r) => !r.ok);
  return { ok: true, sent: results.length - failed.length, failed: failed.length, firstError: failed[0]?.error ?? undefined };
}

/* -------------------------------- alerts ------------------------------- */

export async function markAlertsRead(): Promise<Result> {
  let s;
  try { s = await actionAdmin(); } catch { return fail("forbidden"); }
  try { await tenantTx(s.tenant.id, null, (db) => db.q("update alerts set read_at = now() where read_at is null")); } catch { return fail("failed"); }
  revalidatePath("/app", "layout");
  return { ok: true };
}
