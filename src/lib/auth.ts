import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { hashToken, newToken } from "@/lib/crypto";
import type { StoreRow } from "@/lib/store";

export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-session" : "session";
const SESSION_DAYS = 7;

export type Session = {
  userId: string;
  email: string;
  role: "owner" | "admin";
  fullName: string;
  mustChangePassword: boolean;
  tenant: { id: string; name: string; status: "active" | "suspended" } | null;
  /** The admin's own stores, loaded in the SAME query as the session (saves database round trips). */
  stores: StoreRow[];
  /** Unread alerts + the reminder keys already raised (also loaded in the same query). Admins only. */
  unreadAlerts: number;
  alertKeys: string[];
};

/** Creates a fresh random session token (fixation-safe) and sets the cookie. */
export async function createSession(userId: string) {
  const token = newToken();
  await sql.q("delete from sessions where expires_at < now()");
  await sql.q("insert into sessions (id, user_id, expires_at) values ($1, $2, now() + ($3 || ' days')::interval)", [hashToken(token), userId, String(SESSION_DAYS)]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400,
  });
}

export async function destroySession() {
  const store = await cookies();
  const t = store.get(SESSION_COOKIE)?.value;
  if (t) await sql.q("delete from sessions where id = $1", [hashToken(t)]);
  store.delete(SESSION_COOKIE);
}

export async function currentSessionId() {
  const t = (await cookies()).get(SESSION_COOKIE)?.value;
  return t ? hashToken(t) : null;
}

type Row = {
  id: string; email: string; role: "owner" | "admin"; full_name: string; must_change_password: boolean;
  tenant_id: string | null; tenant_name: string | null; tenant_status: "active" | "suspended" | null;
  stores: (Omit<StoreRow, "starts_at" | "expires_at"> & { starts_at: string | null; expires_at: string | null })[];
  unread: string; alert_keys: string[];
};

/** Validated session, looked up in the database on every request (cached per request). */
export const getSession = cache(async (): Promise<Session | null> => {
  const t = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!t || t.length > 100) return null;
  const [r] = await sql.q<Row>(
    `select u.id, u.email, u.role, u.full_name, u.must_change_password, u.tenant_id,
            t.name as tenant_name, t.status as tenant_status,
            coalesce((select json_agg(json_build_object('id', x.id, 'name', x.name, 'city', x.city, 'status', x.status,
                                                       'period_days', x.period_days, 'starts_at', x.starts_at, 'expires_at', x.expires_at) order by x.created_at)
                        from stores x where x.tenant_id = u.tenant_id and u.role = 'admin'), '[]'::json) as stores,
            (select count(*) from alerts a where a.tenant_id = u.tenant_id and a.read_at is null and u.role = 'admin') as unread,
            coalesce((select array_agg(a.dedupe_key) from alerts a where a.tenant_id = u.tenant_id and a.dedupe_key is not null and u.role = 'admin'), '{}') as alert_keys
       from sessions s join users u on u.id = s.user_id left join tenants t on t.id = u.tenant_id
      where s.id = $1 and s.expires_at > now()`,
    [hashToken(t)],
  );
  if (!r) return null;
  return {
    userId: r.id, email: r.email, role: r.role, fullName: r.full_name, mustChangePassword: r.must_change_password,
    tenant: r.tenant_id ? { id: r.tenant_id, name: r.tenant_name!, status: r.tenant_status! } : null,
    unreadAlerts: Number(r.unread), alertKeys: r.alert_keys ?? [],
    stores: (r.stores ?? []).map((x) => ({ ...x, starts_at: x.starts_at ? new Date(x.starts_at) : null, expires_at: x.expires_at ? new Date(x.expires_at) : null })),
  };
});

/* For pages/layouts: redirect. */
export async function requireOwner() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "owner") redirect("/app");
  if (s.mustChangePassword) redirect("/change-password");
  return s;
}

export async function requireAdmin() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "admin") redirect("/owner");
  if (s.mustChangePassword) redirect("/change-password");
  if (!s.tenant || s.tenant.status !== "active") redirect("/suspended");
  return s as Session & { tenant: NonNullable<Session["tenant"]> };
}

/* For server actions: re-check on EVERY call (never rely on the layout). */
export async function actionOwner() {
  const s = await getSession();
  if (!s || s.role !== "owner" || s.mustChangePassword) throw new Error("Unauthorized");
  return s;
}
export async function actionAdmin() {
  const s = await getSession();
  if (!s || s.role !== "admin" || s.mustChangePassword || s.tenant?.status !== "active") throw new Error("Unauthorized");
  return s as Session & { tenant: NonNullable<Session["tenant"]> };
}
