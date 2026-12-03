import type { Metadata } from "next";
import { ShieldAlert, LogIn, KeyRound, Plug, PlugZap, CalendarClock, CalendarX, CheckCheck, BellOff, type LucideIcon } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { tenantTx } from "@/lib/db";
import { getT } from "@/i18n";
import type { Key } from "@/i18n/en";
import { PageTitle } from "@/components/dash-shell";
import { markAlertsRead } from "../actions";

export const metadata: Metadata = { title: "Alerts" };

type Row = { id: string; kind: string; detail: string | null; created_at: Date; read_at: Date | null };

// colours: red = needs a look, amber = heads-up, green = fine
const look: Record<string, { icon: LucideIcon; tone: string }> = {
  new_login: { icon: LogIn, tone: "amber" }, lockout: { icon: ShieldAlert, tone: "red" }, password_changed: { icon: KeyRound, tone: "amber" },
  api_connected: { icon: Plug, tone: "green" }, api_disconnected: { icon: PlugZap, tone: "amber" },
  expiry: { icon: CalendarClock, tone: "amber" }, expired: { icon: CalendarX, tone: "red" },
};
const toneCls: Record<string, string> = {
  green: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  red: "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
};

export default async function Page() {
  const s = await requireAdmin();
  const { t } = await getT();
  const rows = await tenantTx(s.tenant.id, null, (db) =>
    db.q<Row>("select id, kind, detail, created_at, read_at from alerts order by created_at desc limit 100"));
  const unread = rows.filter((r) => !r.read_at).length;

  // expiry alerts carry "store name|days"; the other kinds carry free text
  const text = (r: Row) => {
    if (r.kind === "expiry" || r.kind === "expired") {
      const [name, days] = (r.detail ?? "|").split("|");
      return r.kind === "expired" ? `${t("alert.expired")}: ${name}` : `${t("alert.expiry")} ${days} ${days === "1" ? t("alert.day") : t("alert.days")}: ${name}`;
    }
    return t(`alert.${r.kind}` as Key);
  };
  const sub = (r: Row) => (r.kind === "expiry" || r.kind === "expired" ? t("alert.expiry.hint") : r.detail ?? "");

  return (
    <>
      <PageTitle
        title={t("alerts.title")} sub={t("alerts.sub")}
        action={unread > 0 && (
          <form action={async () => { "use server"; await markAlertsRead(); }}>
            <button className="btn-secondary"><CheckCheck size={16} />{t("alerts.markread")}</button>
          </form>
        )}
      />
      {rows.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 py-12 text-center text-slate-500">
          <BellOff size={28} className="text-slate-300" />{t("alerts.empty")}
        </div>
      ) : (
        <ol className="card divide-y divide-slate-100 !p-0 dark:divide-slate-800">
          {rows.map((r) => {
            const lk = look[r.kind] ?? { icon: ShieldAlert, tone: "amber" };
            const Icon = lk.icon;
            return (
              <li key={r.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
                <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${toneCls[lk.tone]}`}><Icon size={17} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium leading-snug">
                    {text(r)}
                    {!r.read_at && <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">{t("alerts.new")}</span>}
                  </p>
                  {sub(r) && <p className="mt-0.5 break-words text-xs text-slate-500">{sub(r)}</p>}
                </div>
                <time dateTime={r.created_at.toISOString()} className="shrink-0 pt-0.5 text-xs tabular-nums text-slate-400">
                  {r.created_at.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </time>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
