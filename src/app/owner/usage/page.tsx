import type { Metadata } from "next";
import { Send, AlertTriangle, Plug, Store } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getT } from "@/i18n";
import { LAST14, toBars } from "@/lib/stats";
import { fmtDate } from "@/lib/time";
import { PageTitle } from "@/components/dash-shell";
import { BarChart, ChartCard } from "@/components/charts";

export const metadata: Metadata = { title: "Usage" };

type Row = {
  id: string; name: string; tenant: string; status: string; expires_at: Date | null; api: boolean;
  sent: string; failed: string; last_send: Date | null; customers: string; products: string;
};

export default async function Page() {
  await requireOwner();
  const { t } = await getT();

  const [rows, chart] = await Promise.all([
    sql.q<Row>(
      `select s.id, s.name, t.name as tenant, s.status, s.expires_at, (a.store_id is not null) as api,
              coalesce(m.sent, 0) as sent, coalesce(m.failed, 0) as failed, m.last_send,
              (select count(*) from customers c where c.store_id = s.id) as customers,
              (select count(*) from products p where p.store_id = s.id) as products
         from stores s
         join tenants t on t.id = s.tenant_id
         left join store_api_settings a on a.store_id = s.id
         left join lateral (
           select count(*) filter (where r.status = 'sent') as sent, count(*) filter (where r.status = 'failed') as failed, max(msg.created_at) as last_send
             from messages msg join message_recipients r on r.message_id = msg.id
            where msg.store_id = s.id and msg.channel = 'api' and msg.created_at > now() - interval '30 days') m on true
        order by coalesce(m.sent, 0) desc, s.name limit 200`),
    sql.q<{ day: string; n: string }>(
      `select to_char(d, 'YYYY-MM-DD') as day, count(r.id) as n
         from ${LAST14} left join message_recipients r on r.status = 'sent' and (r.sent_at at time zone 'Asia/Kolkata')::date = d::date
        group by d order by d`),
  ]);

  const n = (v: string | number) => Number(v);
  const sent = rows.reduce((a, r) => a + n(r.sent), 0);
  const failed = rows.reduce((a, r) => a + n(r.failed), 0);
  const apiStores = rows.filter((r) => r.api).length;
  const live = rows.filter((r) => r.status === "active" && r.expires_at && r.expires_at > new Date()).length;
  const kpis = [
    { l: t("usage.sent30"), v: sent, i: Send }, { l: t("usage.failed30"), v: failed, i: AlertTriangle, hot: failed > 0 },
    { l: t("usage.apistores"), v: apiStores, i: Plug }, { l: t("usage.activestores"), v: live, i: Store },
  ];

  return (
    <>
      <PageTitle title={t("owner.usage")} sub={t("usage.sub")} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ l, v, i: Icon, hot }) => (
          <div key={l} className={`card flex items-center gap-4 !p-5 ${hot ? "!border-amber-300 dark:!border-amber-500/40" : ""}`}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><Icon /></span>
            <div className="min-w-0"><p className="text-3xl font-extrabold leading-none">{v}</p><p className="mt-1 text-sm text-slate-500">{l}</p></div>
          </div>
        ))}
      </div>

      <ChartCard title={t("usage.chart")} className="mt-6">
        <BarChart wide data={toBars(chart)} unit={t("usage.unit")} nodata={t("chart.nodata")} />
      </ChartCard>

      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">{t("usage.bystore")}</h2>
      {rows.length === 0 ? (
        <p className="card text-center text-slate-500">{t("usage.empty")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <div key={r.id} className="card !p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{r.name}</p>
                  <p className="truncate text-xs text-slate-500">{r.tenant}</p>
                </div>
                <span className={r.api ? "badge-green" : "badge-slate"}>{r.api ? t("usage.api") : t("usage.noapi")}</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-4">
                <div><dt className="text-xs text-slate-500">{t("usage.sent")}</dt><dd className="font-semibold tabular-nums">{n(r.sent)}</dd></div>
                <div><dt className="text-xs capitalize text-slate-500">{t("api.res.failed")}</dt><dd className={`font-semibold tabular-nums ${n(r.failed) ? "text-rose-600" : ""}`}>{n(r.failed)}</dd></div>
                <div><dt className="text-xs text-slate-500">{t("usage.customers")}</dt><dd className="font-semibold tabular-nums">{n(r.customers)}</dd></div>
                <div><dt className="text-xs text-slate-500">{t("usage.products")}</dt><dd className="font-semibold tabular-nums">{n(r.products)}</dd></div>
              </dl>
              <p className="mt-2 text-xs text-slate-500">{t("usage.last")}: {r.last_send ? fmtDate(r.last_send) : t("usage.never")}</p>
            </div>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-slate-500">{t("usage.note")}</p>
    </>
  );
}
