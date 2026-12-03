import type { Metadata } from "next";
import { Store as StoreIcon, MapPin } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { sql } from "@/lib/db";
import { toStore, type StoreRow, type StoreState } from "@/lib/store";
import { getT } from "@/i18n";
import type { Key } from "@/i18n/en";
import { fmtDate } from "@/lib/time";
import { searchText, likePattern } from "@/lib/validators";
import { PageTitle } from "@/components/dash-shell";
import { ListSearch } from "@/components/list-search";
import { LeftBadge } from "@/components/store-ui";
import { LeftBar } from "@/components/left-bar";
import { StoreActions } from "../client";

export const metadata: Metadata = { title: "Stores" };

type Row = StoreRow & { tenant_name: string; full_name: string | null; email: string | null };
const badge: Record<StoreState, string> = { pending: "badge-amber", active: "badge-green", expired: "badge-red", suspended: "badge-red", rejected: "badge-slate" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireOwner();
  const { t } = await getT();
  const q = searchText((await searchParams).q);
  const rows = await sql.q<Row>(
    `select s.id, s.name, s.city, s.status, s.period_days, s.starts_at, s.expires_at,
            t.name as tenant_name, u.full_name, u.email
       from stores s
       join tenants t on t.id = s.tenant_id
       left join users u on u.tenant_id = t.id and u.role = 'admin'
      where ($1 = '' or s.name ilike $2 or t.name ilike $2 or u.email ilike $2 or u.full_name ilike $2)
      order by (s.status = 'pending') desc, s.expires_at asc nulls last, s.created_at desc
      limit 200`,
    [q, likePattern(q)],
  );
  const stores = rows.map((r) => ({ ...toStore(r), tenant: r.tenant_name, admin: r.full_name, email: r.email }));

  return (
    <>
      <PageTitle title={t("owner.stores")} sub={t("owner.stores.sub")} action={<ListSearch className="w-full sm:w-72" />} />
      <div className="space-y-4">
        {!stores.length && <p className="card text-center text-slate-500">{q ? t("common.noresults") : t("owner.nostores")}</p>}
        {stores.map((s) => (
          <div key={s.id} className={`card ${s.state === "pending" ? "!border-amber-300 dark:!border-amber-500/40" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><StoreIcon size={20} /></span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.name}</p>
                  <p className="truncate text-xs text-slate-500">{t("owner.admin")}: {s.admin} · {s.email}</p>
                  {s.city && <p className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{s.city}</p>}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={badge[s.state]}>{t(`store.status.${s.state}` as Key)}</span>
                {(s.state === "active" || s.state === "expired") && <LeftBadge left={s.left ?? { expired: true, days: 0, hours: 0, level: "expired", percent: 0 }} />}
              </div>
            </div>
            {(s.state === "active" || s.state === "expired") && (
              <div className="mt-4 space-y-2">
                <LeftBar left={s.left} />
                <p className="text-xs text-slate-500">{t("owner.expires")}: {fmtDate(s.expiresAt)} · {t("store.period")}: {s.periodDays} {t("store.days")}</p>
              </div>
            )}
            <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800"><StoreActions id={s.id} state={s.state} /></div>
          </div>
        ))}
      </div>
    </>
  );
}
