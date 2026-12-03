import type { Metadata } from "next";
import Link from "next/link";
import { requireStore } from "@/lib/store";
import { tenantTx } from "@/lib/db";
import { getT } from "@/i18n";
import { searchText, likePattern } from "@/lib/validators";
import { PageTitle } from "@/components/dash-shell";
import { ListSearch } from "@/components/list-search";
import { AddCustomer, CustomerRow, ImportCsv } from "./client";

export const metadata: Metadata = { title: "Customers" };

type Cust = { id: string; name: string; phone: string; tags: string[] };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; tag?: string }> }) {
  const { s, store } = await requireStore();
  const { t } = await getT();
  const sp = await searchParams;
  const q = searchText(sp.q);
  const tag = searchText(sp.tag).slice(0, 24);
  // one round trip: the (filtered) list + the group summary
  const [data] = await tenantTx(s.tenant.id, store.id, (db) =>
    db.q<{ customers: Cust[] | null; groups: { tag: string; n: number }[] | null }>(
      `select (select json_agg(c order by c.name) from (
                 select id, name, phone, tags from customers
                  where ($1 = '' or name ilike $2 or phone like $2 or exists (select 1 from unnest(tags) g where g ilike $2))
                    and ($3 = '' or exists (select 1 from unnest(tags) g where lower(g) = lower($3)))
                  order by name limit 500) c) as customers,
              (select json_agg(g order by g.n desc, g.tag) from (
                 select min(tg) as tag, count(*)::int as n from customers, unnest(tags) tg group by lower(tg)) g) as groups`,
      [q, likePattern(q), tag]));
  const customers = data.customers ?? [];
  const groups = data.groups ?? [];
  const href = (g: string) => {
    const p = new URLSearchParams();
    if (g) p.set("tag", g);
    if (q) p.set("q", q);
    return `/app/customers${p.size ? `?${p}` : ""}`;
  };
  return (
    <>
      <PageTitle title={t("app.customers")} action={<ListSearch className="w-full sm:w-72" />} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr]">
        <AddCustomer />
        <ImportCsv />
      </div>

      {groups.length > 0 && (
        <nav className="mt-6 flex flex-wrap items-center gap-2" aria-label={t("cust.groups")}>
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("cust.groups")}</span>
          {[{ tag: "", n: 0 }, ...groups].map((g) => {
            const on = tag.toLowerCase() === g.tag.toLowerCase();
            return (
              <Link
                key={g.tag || "all"} href={href(g.tag)} aria-current={on ? "page" : undefined}
                className={`rounded-full border px-3 py-1 text-sm font-medium transition ${on
                  ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200"
                  : "border-slate-200 bg-white text-slate-600 hover:border-brand-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`}
              >
                {g.tag || t("log.cat.all")}{g.tag ? ` (${g.n})` : ""}
              </Link>
            );
          })}
        </nav>
      )}

      <div className="card mt-4 overflow-hidden !p-0">
        <div className="hidden gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_5.75rem] dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
          <span>{t("common.name")}</span><span>{t("common.phone")}</span><span>{t("cust.tags")}</span><span className="text-right">{t("common.actions")}</span>
        </div>
        {customers.length ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">{customers.map((x) => <CustomerRow key={x.id} c={x} />)}</div>
        ) : (
          <p className="py-10 text-center text-sm text-slate-500">{q || tag ? t("common.noresults") : t("cust.empty")}</p>
        )}
      </div>
    </>
  );
}
