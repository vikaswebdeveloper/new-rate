import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store, max-age=0" };

/**
 * Tiny "has anything changed?" check used by the live dashboards. Returns only a hash of the CALLER'S
 * OWN state (never data), so the page can refresh the moment the owner / admin changes something.
 *  - admin: their tenant status + their stores (status, period, expiry) - already loaded with the session (1 query)
 *  - owner: counts of stores / enquiries / admins + the newest activity-log id (every owner action writes one)
 */
export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ v: "signed-out" }, { status: 401, headers });

  let v: string;
  if (s.role === "owner") {
    const [r] = await sql.q<{ f: string }>(
      `select md5(concat_ws('|',
         (select coalesce(max(id), 0) from audit_log),
         (select count(*) from stores),
         (select count(*) filter (where status = 'pending') from stores),
         (select count(*) from access_requests),
         (select count(*) filter (where status = 'pending') from access_requests),
         (select count(*) from tenants))) as f`);
    v = r.f;
  } else {
    v = createHash("md5").update(JSON.stringify([s.tenant, s.mustChangePassword, s.stores, s.unreadAlerts, s.alertKeys.length])).digest("hex");
  }
  return NextResponse.json({ v }, { headers });
}
