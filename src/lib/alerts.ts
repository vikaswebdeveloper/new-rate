import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { sql } from "@/lib/db";

export type AlertKind = "new_login" | "lockout" | "password_changed" | "api_connected" | "api_disconnected" | "expiry" | "expired";
/** Security events are also written to the owner's activity log; service reminders are not. */
const SECURITY: AlertKind[] = ["new_login", "lockout", "password_changed", "api_connected", "api_disconnected"];

/** Raises one alert for an admin account (and, for security events, an activity-log row the owner can see). Trusted server code only. */
export async function raiseAlert(a: {
  kind: AlertKind; tenantId: string | null; userId?: string | null; storeId?: string | null; detail?: string; dedupeKey?: string;
}) {
  const security = SECURITY.includes(a.kind);
  if (!a.tenantId) {
    // the owner has no tenant: only the activity log records it
    if (security) await sql.q("insert into audit_log (actor_id, action, meta) values ($1, $2, $3::jsonb)", [a.userId ?? null, `security.${a.kind}`, JSON.stringify({ detail: a.detail?.slice(0, 300) ?? null })]);
    return;
  }
  await sql.q(
    `with al as (
       insert into alerts (tenant_id, store_id, kind, detail, dedupe_key) values ($1, $2, $3, $4, $5)
       on conflict (tenant_id, dedupe_key) do nothing returning id)
     insert into audit_log (actor_id, action, target, meta)
       select $6::uuid, $7, $10::text, $8::jsonb where $9::bool and exists (select 1 from al)`,
    [a.tenantId, a.storeId ?? null, a.kind, a.detail?.slice(0, 300) ?? null, a.dedupeKey ?? null,
     a.userId ?? null, `security.${a.kind}`, JSON.stringify({ detail: a.detail?.slice(0, 300) ?? null }), security, a.tenantId],
  );
}

/** Coarse "Chrome on Windows" from the User-Agent (enough to recognise a different device; never trusted for anything else). */
export function deviceOf(ua: string) {
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox"
    : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iOS/.test(ua) ? "iOS"
    : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown OS";
  return { browser, os, label: `${browser} on ${os}` };
}

export async function requestInfo() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 64) || "unknown";
  const ua = (h.get("user-agent") ?? "").slice(0, 200);
  return { ip, ua, device: deviceOf(ua) };
}

/**
 * Remembers the device a user just signed in from. If it is a NEW device for an account that has signed in before,
 * the admin gets an alert (and the owner sees it in the activity log).
 */
export async function recordLogin(userId: string, tenantId: string | null) {
  const { ip, ua, device } = await requestInfo();
  const fp = createHash("sha256").update(`${device.browser}|${device.os}`).digest("hex").slice(0, 32);
  const [r] = await sql.q<{ prev: string; inserted: boolean }>(
    `with prev as (select count(*) as n from known_devices where user_id = $1),
          ins as (insert into known_devices (user_id, fp, ip, ua) values ($1, $2, $3, $4)
                  on conflict (user_id, fp) do update set last_seen = now(), ip = excluded.ip
                  returning (xmax = 0) as inserted)
     select (select n from prev) as prev, (select inserted from ins) as inserted`,
    [userId, fp, ip, ua],
  );
  if (r?.inserted) {
    // keep only the 20 most recent devices per user
    void sql.q("delete from known_devices where user_id = $1 and fp not in (select fp from known_devices where user_id = $1 order by last_seen desc limit 20)", [userId]).catch(() => {});
    if (Number(r.prev) > 0) await raiseAlert({ kind: "new_login", tenantId, userId, detail: `${device.label} · IP ${ip}` });
  }
}

/** Reminder buckets: the smallest of 7 / 3 / 1 days that still covers the time left, or null when more than 7 days remain. */
export function expiryBucket(msLeft: number): 7 | 3 | 1 | null {
  const days = msLeft / 86_400_000;
  return days <= 1 ? 1 : days <= 3 ? 3 : days <= 7 ? 7 : null;
}
