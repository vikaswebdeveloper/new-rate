import type { Metadata } from "next";
import { requireOwner } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getT } from "@/i18n";
import { searchText, likePattern } from "@/lib/validators";
import { PageTitle } from "@/components/dash-shell";
import { ListSearch } from "@/components/list-search";
import { RequestActions } from "../client";

export const metadata: Metadata = { title: "Access requests" };

type R = { id: string; business_name: string; full_name: string; email: string; phone: string | null; note: string | null; status: string; created_at: Date };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireOwner();
  const { t } = await getT();
  const q = searchText((await searchParams).q);
  const reqs = await sql.q<R>(
    "select * from access_requests where ($1 = '' or business_name ilike $2 or full_name ilike $2 or email ilike $2 or note ilike $2) order by (status = 'pending') desc, created_at desc limit 100",
    [q, likePattern(q)],
  );
  const badge = (s: string) => (s === "approved" ? "badge-green" : s === "rejected" ? "badge-red" : "badge-amber");
  return (
    <>
      <PageTitle title={t("owner.requests")} action={<ListSearch className="w-full sm:w-72" />} />
      <div className="space-y-4">
        {!reqs.length && <p className="card text-center text-slate-500">{q ? t("common.noresults") : t("common.none")}</p>}
        {reqs.map((r) => (
          <div key={r.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                {/* React escapes all of these values (no raw HTML) */}
                <p className="font-semibold">{r.business_name}</p>
                <p className="text-sm text-slate-500">{r.full_name} · {r.email}{r.phone ? ` · ${r.phone}` : ""}</p>
                {r.note && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{r.note}</p>}
                <p className="mt-2 text-xs text-slate-400">{r.created_at.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
              </div>
              <span className={badge(r.status)}>{r.status === "pending" ? t("common.pending") : r.status}</span>
            </div>
            {r.status === "pending" && <div className="mt-4"><RequestActions id={r.id} /></div>}
          </div>
        ))}
      </div>
    </>
  );
}
