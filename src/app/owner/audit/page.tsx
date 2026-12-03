import type { Metadata } from "next";
import Link from "next/link";
import {
  UserPlus, UserCog, UserX, KeyRound, Store, CalendarClock, CalendarPlus, Ban, RotateCcw, CircleCheck, CircleX, Trash2, Inbox, Activity, LogIn, ShieldAlert, Plug, PlugZap, type LucideIcon,
} from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getT } from "@/i18n";
import type { Key } from "@/i18n/en";
import { LAST14, toBars } from "@/lib/stats";
import { searchText, likePattern } from "@/lib/validators";
import { PageTitle } from "@/components/dash-shell";
import { ListSearch } from "@/components/list-search";
import { BarChart, ChartCard } from "@/components/charts";

export const metadata: Metadata = { title: "Activity log" };

type Cat = "all" | "admins" | "stores" | "requests" | "security";
const cats: Cat[] = ["all", "admins", "stores", "requests", "security"];
const prefix: Record<Exclude<Cat, "all">, string> = { admins: "admin.%", stores: "store.%", requests: "request.%", security: "security.%" };

// action -> icon + colour. Colours mean: green = granted/created, amber = changed, red = removed/blocked.
const look: Record<string, { icon: LucideIcon; tone: string }> = {
  "admin.create": { icon: UserPlus, tone: "green" }, "request.approve": { icon: CircleCheck, tone: "green" }, "request.reject": { icon: CircleX, tone: "red" },
  "admin.active": { icon: RotateCcw, tone: "green" }, "admin.suspended": { icon: Ban, tone: "red" }, "admin.reset_password": { icon: KeyRound, tone: "amber" },
  "admin.delete": { icon: UserX, tone: "red" }, "store.approve": { icon: Store, tone: "green" }, "store.set_period": { icon: CalendarClock, tone: "amber" },
  "store.extend": { icon: CalendarPlus, tone: "green" }, "store.suspend": { icon: Ban, tone: "red" }, "store.activate": { icon: RotateCcw, tone: "green" },
  "store.reject": { icon: CircleX, tone: "red" }, "store.delete": { icon: Trash2, tone: "red" },
  "security.new_login": { icon: LogIn, tone: "amber" }, "security.lockout": { icon: ShieldAlert, tone: "red" }, "security.password_changed": { icon: KeyRound, tone: "amber" },
  "security.api_connected": { icon: Plug, tone: "green" }, "security.api_disconnected": { icon: PlugZap, tone: "amber" },
};
const toneCls: Record<string, string> = {
  green: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  red: "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
  slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

type Row = {
  id: string; action: string; created_at: Date; day: string; meta: Record<string, unknown> | null;
  who: string | null; tname: string | null; sname: string | null;
};

const fillIn = (tpl: string, vars: Record<string, unknown>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined || vars[k] === null ? "–" : String(vars[k])));

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  await requireOwner();
  const { t } = await getT();
  const sp = await searchParams;
  const q = searchText(sp.q);
  const cat: Cat = cats.includes(sp.type as Cat) ? (sp.type as Cat) : "all";
  const like = cat === "all" ? "%" : prefix[cat];

  const [rows, chart] = await Promise.all([
    sql.q<Row>(
      `select a.id, a.action, a.created_at, to_char(a.created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as day, a.meta,
              u.email as who, tn.name as tname, st.name as sname
         from audit_log a
         left join users u on u.id = a.actor_id
         left join tenants tn on tn.id::text = a.target
         left join stores st on st.id::text = a.target
        where a.action like $1
          and ($2 = '' or a.action ilike $3 or a.meta::text ilike $3 or u.email ilike $3 or tn.name ilike $3 or st.name ilike $3)
        order by a.id desc limit 150`,
      [like, q, likePattern(q)],
    ),
    sql.q<{ day: string; n: string }>(
      `select to_char(d, 'YYYY-MM-DD') as day, count(a.id) as n
         from ${LAST14} left join audit_log a on (a.created_at at time zone 'Asia/Kolkata')::date = d::date
        group by d order by d`),
  ]);

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const yesterday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() - 864e5));
  const dayLabel = (d: string) => d === today ? t("log.today") : d === yesterday ? t("log.yesterday")
    : new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  const groups = new Map<string, Row[]>();
  for (const r of rows) groups.set(r.day, [...(groups.get(r.day) ?? []), r]);

  const href = (c: Cat) => {
    const p = new URLSearchParams();
    if (c !== "all") p.set("type", c);
    if (q) p.set("q", q);
    return `/owner/audit${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageTitle title={t("owner.audit")} sub={t("log.sub")} action={<ListSearch className="w-full sm:w-72" />} />

      <ChartCard title={t("log.chart")} className="mb-6">
        <BarChart wide data={toBars(chart)} unit={t("chart.events")} nodata={t("chart.nodata")} />
      </ChartCard>

      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Filter">
        {cats.map((c) => (
          <Link
            key={c} href={href(c)} aria-current={c === cat ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${c === cat
              ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200"
              : "border-slate-200 bg-white text-slate-600 hover:border-brand-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`}
          >
            {t(`log.cat.${c}` as Key)}
          </Link>
        ))}
      </nav>

      {rows.length === 0 && (
        <div className="card flex flex-col items-center gap-2 py-12 text-center text-slate-500">
          <Activity size={28} className="text-slate-300" />{q ? t("common.noresults") : t("log.empty")}
        </div>
      )}

      <div className="space-y-7">
        {[...groups.entries()].map(([day, items]) => (
          <section key={day}>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">{dayLabel(day)}</h2>
            <ol className="card relative divide-y divide-slate-100 !p-0 dark:divide-slate-800">
              {items.map((r) => {
                const lk = look[r.action] ?? { icon: Activity, tone: "slate" };
                const Icon = lk.icon;
                const key = `log.${r.action}` as Key;
                const known = r.action in look;
                const name = (r.meta?.name as string | undefined) ?? r.sname ?? r.tname ?? undefined;
                const text = known
                  ? fillIn(t(key), { name: name ? `“${name}”` : "–", email: r.meta?.email, days: r.meta?.days, detail: r.meta?.detail })
                  : r.action;
                return (
                  <li key={r.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${toneCls[lk.tone]}`}><Icon size={17} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-snug">{text}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {r.who ? `${t("log.by")} ${r.who}` : ""}{r.meta?.tenant ? ` · ${r.meta.tenant as string}` : ""}
                      </p>
                    </div>
                    <time dateTime={r.created_at.toISOString()} className="shrink-0 pt-0.5 text-xs tabular-nums text-slate-400">
                      {r.created_at.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}
                    </time>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
