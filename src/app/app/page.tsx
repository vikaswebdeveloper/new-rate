import { Package, Users, AlertTriangle, CalendarClock, TriangleAlert } from "lucide-react";
import { requireStore } from "@/lib/store";
import { tenantTx } from "@/lib/db";
import { getT } from "@/i18n";
import { fmtDate, formatLeft } from "@/lib/time";
import { PageTitle } from "@/components/dash-shell";
import { LeftBar } from "@/components/left-bar";
import { LeftBadge } from "@/components/store-ui";
import { LAST14, toBars } from "@/lib/stats";
import { BarChart, ChartCard, DonutChart, tone } from "@/components/charts";

export default async function Page() {
  const { s, store } = await requireStore();
  const { t } = await getT();
  // ONE database round trip for everything on this page
  const [d] = await tenantTx(s.tenant.id, store.id, (db) =>
    db.q<{ products: string; customers: string; fresh: string; stale: string; none: string; reached: { day: string; n: number }[] }>(
      `select (select count(*) from products) as products,
              (select count(*) from customers) as customers,
              (select count(*) from products where price is not null
                  and (price_updated_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date) as fresh,
              (select count(*) from products where price is not null
                  and (price_updated_at is null or (price_updated_at at time zone 'Asia/Kolkata')::date <> (now() at time zone 'Asia/Kolkata')::date)) as stale,
              (select count(*) from products where price is null) as none,
              (select json_agg(json_build_object('day', z.day, 'n', z.n) order by z.day) from (
                 select to_char(d, 'YYYY-MM-DD') as day, count(x.id) as n
                   from ${LAST14} left join message_recipients x on x.status = 'sent' and (x.sent_at at time zone 'Asia/Kolkata')::date = d::date
                  group by d) z) as reached`));
  const r = d;
  const reached = d.reached ?? [];

  const stats = [
    { l: t("app.stat.products"), v: Number(r.products), i: Package },
    { l: t("app.stat.customers"), v: Number(r.customers), i: Users },
    { l: t("app.stat.pending"), v: Number(r.stale) + Number(r.none), i: AlertTriangle },
  ];
  const soon = store.left && store.left.level !== "ok";
  return (
    <>
      <PageTitle title={`${t("app.welcome")}, ${s.fullName}`} sub={store.name} />

      {soon && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" />
          <p><strong>{formatLeft(t, store.left)}.</strong> {t("store.warn")}</p>
        </div>
      )}

      <div className="card mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex shrink-0 h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><CalendarClock size={20} /></span>
            <div>
              <p className="text-sm font-semibold">{t("store.timeleft")}</p>
              <p className="text-xs text-slate-500">{t("store.expires")}: {fmtDate(store.expiresAt)} · {store.periodDays} {t("store.days")}</p>
            </div>
          </div>
          <LeftBadge left={store.left} />
        </div>
        <div className="mt-4"><LeftBar left={store.left} /></div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(({ l, v, i: Icon }) => (
          <div key={l} className="card card-hover flex items-center gap-4">
            <span className="flex shrink-0 h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><Icon /></span>
            <div><p className="text-3xl font-extrabold">{v}</p><p className="text-sm text-slate-500">{l}</p></div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title={t("chart.fresh.t")}>
          <DonutChart
            centerLabel={t("app.stat.products")} nodata={t("chart.nodata")}
            slices={[
              { label: t("chart.fresh.updated"), value: Number(r.fresh), ...tone.green },
              { label: t("chart.fresh.stale"), value: Number(r.stale), ...tone.amber },
              { label: t("chart.fresh.none"), value: Number(r.none), ...tone.slate },
            ]}
          />
        </ChartCard>
        <ChartCard title={t("chart.reached.t")} sub={t("chart.last14")}>
          <BarChart data={toBars(reached)} unit={t("chart.sent")} nodata={t("chart.nodata")} />
        </ChartCard>
      </div>
    </>
  );
}
