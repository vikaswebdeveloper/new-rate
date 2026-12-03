import type { Metadata } from "next";
import { requireStore } from "@/lib/store";
import { tenantTx } from "@/lib/db";
import { getT } from "@/i18n";
import { PageTitle } from "@/components/dash-shell";

export const metadata: Metadata = { title: "History" };

export default async function Page() {
  const { s, store } = await requireStore();
  const { t } = await getT();
  const messages = await tenantTx(s.tenant.id, store.id, (db) =>
    db.q<{ id: string; body: string; created_at: Date; channel: string; total: string; sent: string; failed: string; errs: string[] | null }>(
      `select m.id, m.body, m.created_at, m.channel,
              count(r.id) as total, count(r.id) filter (where r.status = 'sent') as sent,
              count(r.id) filter (where r.status = 'failed') as failed,
              (array_agg(distinct r.error) filter (where r.error is not null))[1:3] as errs
         from messages m left join message_recipients r on r.message_id = m.id
        group by m.id order by m.created_at desc limit 50`));
  return (
    <>
      <PageTitle title={t("app.history")} />
      {!messages.length && <p className="card text-center text-slate-500">{t("hist.empty")}</p>}
      <div className="space-y-4">
        {messages.map((m) => (
          <details key={m.id} className="card !p-5">
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 marker:hidden">
              <span className="font-medium">{m.created_at.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</span>
              <span className="flex gap-2">
                <span className="badge-slate">{m.total} {t("hist.recipients")}</span>
                {m.channel === "api" && <span className="badge-slate">API</span>}
                <span className="badge-green">{m.sent} {t("common.sent")}</span>
                {Number(m.failed) > 0 && <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">{m.failed} {t("api.res.failed")}</span>}
              </span>
            </summary>
            {m.errs?.length ? <p className="mt-3 break-words text-xs text-rose-600 dark:text-rose-300">{m.errs.join(" · ")}</p> : null}
            <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-sm dark:bg-slate-800/60">{m.body}</pre>
          </details>
        ))}
      </div>
    </>
  );
}
