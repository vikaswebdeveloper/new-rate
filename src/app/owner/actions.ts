"use server";
import { revalidatePath } from "next/cache";
import { actionOwner } from "@/lib/auth";
import { sql, tx, type Db } from "@/lib/db";
import { createAdminSchema, daysSchema, uuid } from "@/lib/validators";
import { generateTempPassword, hashPassword } from "@/lib/crypto";

export type OwnerResult =
  | { ok: true; email?: string; password?: string }
  | { ok: false; error: "invalid" | "exists" | "failed" | "forbidden" };

async function guard() {
  try { return await actionOwner(); } catch { return null; }
}
const bad = (error: "invalid" | "failed" | "forbidden" = "invalid"): OwnerResult => ({ ok: false, error });

const audit = (db: Db, actor: string, action: string, target?: string, meta?: Record<string, unknown>) =>
  db.q("insert into audit_log (actor_id, action, target, meta) values ($1, $2, $3, $4)", [actor, action, target ?? null, meta ? JSON.stringify(meta) : null]);

/** Creates tenant + admin user + the first store (already approved, for `days` days). */
async function createTenantAdmin(
  actor: string, v: { business: string; name: string; email: string; phone: string }, days: number, requestId?: string,
): Promise<OwnerResult> {
  const password = generateTempPassword();
  const hash = await hashPassword(password);
  try {
    await tx(async (db) => {
      const [t] = await db.q<{ id: string }>("insert into tenants (name) values ($1) returning id", [v.business]);
      await db.q(
        "insert into users (email, password_hash, role, tenant_id, full_name, phone, must_change_password) values ($1, $2, 'admin', $3, $4, $5, true)",
        [v.email, hash, t.id, v.name, v.phone || null],
      );
      await db.q(
        `insert into stores (tenant_id, name, status, period_days, starts_at, expires_at)
         values ($1, $2, 'active', $3::int, now(), now() + make_interval(days => $3::int))`,
        [t.id, v.business, days],
      );
      if (requestId) await db.q("update access_requests set status = 'approved' where id = $1", [requestId]);
      await audit(db, actor, requestId ? "request.approve" : "admin.create", t.id, { name: v.business, business: v.business, email: v.email, days });
    });
  } catch (e) {
    return { ok: false, error: (e as { code?: string }).code === "23505" ? "exists" : "failed" };
  }
  revalidatePath("/owner", "layout");
  return { ok: true, email: v.email, password };
}

export async function createAdmin(fd: FormData): Promise<OwnerResult> {
  const s = await guard(); if (!s) return bad("forbidden");
  const p = createAdminSchema.safeParse({
    business: fd.get("business"), name: fd.get("name"), email: fd.get("email"), phone: fd.get("phone") ?? "",
  });
  const days = daysSchema.safeParse(fd.get("days") || 30);
  if (!p.success || !days.success) return bad();
  return createTenantAdmin(s.userId, p.data, days.data);
}

export async function approveRequest(id: string, daysRaw: number = 30): Promise<OwnerResult> {
  const s = await guard(); if (!s) return bad("forbidden");
  const days = daysSchema.safeParse(daysRaw);
  if (!uuid.safeParse(id).success || !days.success) return bad();
  const [r] = await sql.q<{ business_name: string; full_name: string; email: string; phone: string | null }>(
    "select business_name, full_name, email, phone from access_requests where id = $1 and status = 'pending'", [id]);
  if (!r) return bad();
  const parsed = createAdminSchema.safeParse({ business: r.business_name, name: r.full_name, email: r.email, phone: r.phone ?? "" });
  if (!parsed.success) return bad();
  return createTenantAdmin(s.userId, parsed.data, days.data, id);
}

export async function rejectRequest(id: string): Promise<OwnerResult> {
  const s = await guard(); if (!s) return bad("forbidden");
  if (!uuid.safeParse(id).success) return bad();
  try {
    await tx(async (db) => {
      const [q] = await db.q<{ business_name: string }>("update access_requests set status = 'rejected' where id = $1 and status = 'pending' returning business_name", [id]);
      await audit(db, s.userId, "request.reject", id, { name: q?.business_name });
    });
  } catch { return bad("failed"); }
  revalidatePath("/owner", "layout");
  return { ok: true };
}

/* ------------------------------ admin accounts ------------------------------ */

export async function setTenantStatus(id: string, status: "active" | "suspended"): Promise<OwnerResult> {
  const s = await guard(); if (!s) return bad("forbidden");
  if (!uuid.safeParse(id).success || !["active", "suspended"].includes(status)) return bad();
  try {
    await tx(async (db) => {
      const [t] = await db.q<{ name: string }>("update tenants set status = $2 where id = $1 returning name", [id, status]);
      await audit(db, s.userId, `admin.${status}`, id, { name: t?.name });
    });
  } catch { return bad("failed"); }
  revalidatePath("/owner", "layout");
  return { ok: true };
}

export async function resetAdminPassword(tenantId: string): Promise<OwnerResult> {
  const s = await guard(); if (!s) return bad("forbidden");
  if (!uuid.safeParse(tenantId).success) return bad();
  const password = generateTempPassword();
  const hash = await hashPassword(password);
  try {
    return await tx(async (db) => {
      const [u] = await db.q<{ id: string; email: string }>(
        "update users set password_hash = $2, must_change_password = true, failed_attempts = 0, locked_until = null where tenant_id = $1 and role = 'admin' returning id, email",
        [tenantId, hash]);
      if (!u) return bad();
      await db.q("delete from sessions where user_id = $1", [u.id]); // sign them out everywhere
      const [t] = await db.q<{ name: string }>("select name from tenants where id = $1", [tenantId]);
      await audit(db, s.userId, "admin.reset_password", tenantId, { name: t?.name });
      return { ok: true as const, email: u.email, password };
    });
  } catch { return bad("failed"); }
}

export async function deleteAdmin(tenantId: string): Promise<OwnerResult> {
  const s = await guard(); if (!s) return bad("forbidden");
  if (!uuid.safeParse(tenantId).success) return bad();
  try {
    await tx(async (db) => {
      const [t] = await db.q<{ name: string }>("delete from tenants where id = $1 returning name", [tenantId]); // cascades: users, sessions, stores and all store data
      await audit(db, s.userId, "admin.delete", tenantId, { name: t?.name });
    });
  } catch { return bad("failed"); }
  revalidatePath("/owner", "layout");
  return { ok: true };
}

/* ---------------------------------- stores ---------------------------------- */

async function storeOp(
  name: string, id: string, run: (db: Db, actor: string) => Promise<number>, meta?: Record<string, unknown>,
): Promise<OwnerResult> {
  const s = await guard(); if (!s) return bad("forbidden");
  if (!uuid.safeParse(id).success) return bad();
  try {
    const changed = await tx(async (db) => {
      const [info] = await db.q<{ name: string; tenant: string }>(
        "select s.name, t.name as tenant from stores s join tenants t on t.id = s.tenant_id where s.id = $1", [id]);
      const n = await run(db, s.userId);
      if (n > 0) await audit(db, s.userId, name, id, { ...meta, name: info?.name, tenant: info?.tenant });
      return n;
    });
    if (!changed) return bad(); // wrong state (e.g. already approved) - nothing was changed
  } catch { return bad("failed"); }
  revalidatePath("/owner", "layout");
  return { ok: true };
}

/** Pending -> active for `days` days (counted from now). */
export async function approveStore(id: string, daysRaw: number): Promise<OwnerResult> {
  const days = daysSchema.safeParse(daysRaw);
  if (!days.success) return bad();
  return storeOp("store.approve", id, async (db) =>
    (await db.q(
      `update stores set status = 'active', period_days = $2::int, starts_at = now(), expires_at = now() + make_interval(days => $2::int)
        where id = $1 and status = 'pending' returning id`, [id, days.data])).length, { days: days.data });
}

/** Restart the period: runs for exactly `days` days from now. */
export async function setStorePeriod(id: string, daysRaw: number): Promise<OwnerResult> {
  const days = daysSchema.safeParse(daysRaw);
  if (!days.success) return bad();
  return storeOp("store.set_period", id, async (db) =>
    (await db.q(
      `update stores set period_days = $2::int, starts_at = now(), expires_at = now() + make_interval(days => $2::int)
        where id = $1 and status = 'active' returning id`, [id, days.data])).length, { days: days.data });
}

/** Add `days` on top of the current expiry (or from now, if already expired). */
export async function extendStore(id: string, daysRaw: number): Promise<OwnerResult> {
  const days = daysSchema.safeParse(daysRaw);
  if (!days.success) return bad();
  return storeOp("store.extend", id, async (db) =>
    (await db.q(
      `update stores set
         starts_at = case when expires_at <= now() then now() else starts_at end,
         expires_at = greatest(now(), expires_at) + make_interval(days => $2::int)
       where id = $1 and status = 'active' returning id`, [id, days.data])).length > 0 && (await db.q(
      `update stores set period_days = least(3650, greatest(1, ceil(extract(epoch from (expires_at - starts_at)) / 86400)::int))
        where id = $1 returning id`, [id])).length > 0 ? 1 : 0, { days: days.data });
}

export async function setStoreStatus(id: string, status: "active" | "suspended"): Promise<OwnerResult> {
  if (!["active", "suspended"].includes(status)) return bad();
  return storeOp(`store.${status === "active" ? "activate" : "suspend"}`, id, async (db) =>
    (await db.q(
      status === "suspended"
        ? "update stores set status = 'suspended' where id = $1 and status = 'active' returning id"
        : "update stores set status = 'active' where id = $1 and status = 'suspended' and expires_at is not null returning id",
      [id])).length);
}

export async function rejectStore(id: string): Promise<OwnerResult> {
  return storeOp("store.reject", id, async (db) =>
    (await db.q("update stores set status = 'rejected' where id = $1 and status = 'pending' returning id", [id])).length);
}

export async function deleteStore(id: string): Promise<OwnerResult> {
  return storeOp("store.delete", id, async (db) => (await db.q("delete from stores where id = $1 returning id", [id])).length);
}
