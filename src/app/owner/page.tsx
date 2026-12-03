import Link from "next/link";
import { ShieldCheck, Store, Inbox, Hourglass, ArrowRight } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { sql } from "@/lib/db";
import { toStore, type StoreRow } from "@/lib/store";
import { getT } from "@/i18n";
import { fmtDate } from "@/lib/time";
import { LAST14, toBars } from "@/lib/stats";
import { PageTitle } from "@/components/dash-shell";
import { LeftBadge } from "@/components/store-ui";
import { BarChart, ChartCard, DonutChart, tone } from "@/components/charts";

export default async function Page() {
  await requireOwner();
  const { t } = await getT();

  const [[r], [st], [en], act, soon] = await Promise.all([
    sql.q<{ admins: string }>("select count(*) as admins from tenants"),
    sql.q<{ active: string; expired: string; pending: string; suspended: string; rejected: string }>(
      `select count(*) filter (where status = 'active' and expires_at > now()) as active,
              count(*) filter (where status = 'active' and expires_at <= now()) as expired,
              count(*) filter (where status = 'pending') as pending,
              count(*) filter (where status = 'suspended') as suspended,
              count(*) filter (where status = 'rejected') as rejected
         from stores`),
    sql.q<{ pending: string; approved: string; rejected: string }>(
      `select count(*) filter (where status = 'pending') as pending,
              count(*) filter (where status = 'approved') as approved,
              count(*) filter (where status = 'rejected') as rejected
         from access_requests`),
    sql.q<{ day: string; n: string }>(
      `select to_char(d, 'YYYY-MM-DD') as day, count(a.id) as n
         from ${LAST14} left join audit_log a on (a.created_at at time zone 'Asia/Kolkata')::date = d::date
        group by d order by d`),
    sql.q<StoreRow & { tenant_name: string; admin: string | null }>(
      `select s.id, s.name, s.city, s.status, s.period_days, s.starts_at, s.expires_at, t.name as tenant_name, u.full_name as admin
         from stores s join tenants t on t.id = s.tenant_id left join users u on u.tenant_id = t.id and u.role = 'admin'
        where s.status = 'active' and s.expires_at <= now() + interval '7 days'
        order by s.expires_at limit 6`),
  ]);

  const n = (v: string) => Number(v);
  const totalStores = n(st.active) + n(st.expired) + n(st.pending) + n(st.suspended) + n(st.rejected);
  const kpis = [
    { l: t("owner.stat.admins"), v: n(r.admins), i: ShieldCheck, href: "/owner/admins" },
    { l: t("owner.stat.stores"), v: totalStores, i: Store, href: "/owner/stores" },
    { l: t("owner.stat.pendingstores"), v: n(st.pending), i: Hourglass, href: "/owner/stores", hot: n(st.pending) > 0 },
    { l: t("owner.stat.requests"), v: n(en.pending), i: Inbox, href: "/owner/requests", hot: n(en.pending) > 0 },
  ];

  return (
    <>
      <PageTitle title={t("owner.dashboard")} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ l, v, i: Icon, href, hot }) => (
          <Link key={l} href={href} className={`card card-hover flex items-center gap-4 !p-5 ${hot ? "!border-amber-300 dark:!border-amber-500/40" : ""}`}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><Icon /></span>
            <div className="min-w-0"><p className="text-3xl font-extrabold leading-none">{v}</p><p className="mt-1 text-sm text-slate-500">{l}</p></div>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title={t("chart.stores.t")}>
          <DonutChart
            centerLabel={t("chart.total")} nodata={t("chart.nodata")}
            slices={[
              { label: t("store.status.active"), value: n(st.active), ...tone.green },
              { label: t("store.status.pending"), value: n(st.pending), ...tone.amber },
              { label: t("store.status.expired"), value: n(st.expired), ...tone.red },
              { label: t("store.status.suspended"), value: n(st.suspended), ...tone.orange },
              { label: t("store.status.rejected"), value: n(st.rejected), ...tone.slate },
            ]}
          />
        </ChartCard>
        <ChartCard title={t("chart.enq.t")}>
          <DonutChart
            centerLabel={t("chart.total")} nodata={t("chart.nodata")}
            slices={[
              { label: t("common.pending"), value: n(en.pending), ...tone.amber },
              { label: t("owner.status.approved"), value: n(en.approved), ...tone.green },
              { label: t("owner.status.rejected"), value: n(en.rejected), ...tone.slate },
            ]}
          />
        </ChartCard>
        <ChartCard title={t("chart.activity.t")} sub={t("chart.last14")} action={<Link href="/owner/audit" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">{t("owner.audit")} <ArrowRight size={12} className="inline" /></Link>}>
          <BarChart data={toBars(act)} unit={t("chart.events")} nodata={t("chart.nodata")} />
        </ChartCard>
        <ChartCard title={t("chart.expiring.t")} action={<Link href="/owner/stores" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">{t("chart.manage")} <ArrowRight size={12} className="inline" /></Link>}>
          {soon.length === 0 ? <p className="text-sm text-slate-500">{t("chart.expiring.none")}</p> : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {soon.map((x) => {
                const s = toStore(x);
                return (
                  <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{x.name}</p>
                      <p className="truncate text-xs text-slate-500">{x.admin ?? x.tenant_name} · {fmtDate(x.expires_at)}</p>
                    </div>
                    <LeftBadge left={s.left ?? { expired: true, days: 0, hours: 0, level: "expired", percent: 0 }} />
                  </li>
                );
              })}
            </ul>
          )}
        </ChartCard>
      </div>
    </>
  );
}
