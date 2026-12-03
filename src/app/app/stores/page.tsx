import type { Metadata } from "next";
import { Store as StoreIcon, MapPin, Hourglass, CircleCheck, CircleX, Ban, TimerOff } from "lucide-react";
import { getStoreContext, type StoreState } from "@/lib/store";
import { getT } from "@/i18n";
import { fmtDate } from "@/lib/time";
import type { Key } from "@/i18n/en";
import { PageTitle } from "@/components/dash-shell";
import { LeftBar } from "@/components/left-bar";
import { LeftBadge } from "@/components/store-ui";
import { AddStoreForm, UseStoreButton } from "./client";

export const metadata: Metadata = { title: "Stores" };

const badge: Record<StoreState, string> = {
  pending: "badge-amber", active: "badge-green", expired: "badge-red", suspended: "badge-red", rejected: "badge-slate",
};
const icon = { pending: Hourglass, active: CircleCheck, expired: TimerOff, suspended: Ban, rejected: CircleX } as const;
const desc: Partial<Record<StoreState, Key>> = {
  pending: "store.pending.d", expired: "store.expired.d", suspended: "store.suspended.d", rejected: "store.rejected.d",
};

export default async function Page() {
  const { stores, current } = await getStoreContext();
  const { t } = await getT();
  return (
    <>
      <PageTitle title={t("store.title")} sub={t("store.sub")} />

      {!current && (
        <div className="card mb-6 border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10">
          <p className="font-semibold">{t("store.none.t")}</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t("store.none.d")}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {stores.map((st) => {
          const Icon = icon[st.state];
          const d = desc[st.state];
          return (
            <div key={st.id} className={`card card-hover ${current?.id === st.id ? "!border-brand-500 ring-2 ring-brand-500/25" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><StoreIcon size={20} /></span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{st.name}</p>
                    {st.city && <p className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{st.city}</p>}
                  </div>
                </div>
                <span className={`${badge[st.state]} gap-1`}><Icon size={12} />{t(`store.status.${st.state}` as Key)}</span>
              </div>

              {st.state === "active" && (
                <div className="mt-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><LeftBadge left={st.left} /><span className="text-xs text-slate-500">{t("store.expires")}: {fmtDate(st.expiresAt)}</span></div>
                  <LeftBar left={st.left} />
                  <p className="text-xs text-slate-500">{t("store.period")}: {st.periodDays} {t("store.days")}</p>
                  {current?.id === st.id ? <span className="badge-green">{t("store.using")}</span> : <UseStoreButton id={st.id} />}
                </div>
              )}
              {st.state === "expired" && <p className="mt-4 text-xs text-slate-500">{t("store.expires")}: {fmtDate(st.expiresAt)}</p>}
              {d && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">{t(d)}</p>}
            </div>
          );
        })}
      </div>

      <h2 className="mb-3 mt-10 text-lg font-semibold">{t("store.add")}</h2>
      <AddStoreForm />
    </>
  );
}
