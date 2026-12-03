"use client";
import { useRef, useState, useTransition } from "react";
import { Copy, KeyRound, Trash2, Ban, RotateCcw, Check, X, UserPlus, CalendarPlus, CalendarClock } from "lucide-react";
import { useT } from "@/i18n/provider";
import {
  createAdmin, approveRequest, rejectRequest, setTenantStatus, resetAdminPassword, deleteAdmin,
  approveStore, setStorePeriod, extendStore, setStoreStatus, rejectStore, deleteStore, type OwnerResult,
} from "./actions";

type Creds = { email?: string; password?: string };

function useMsg() {
  const { t } = useT();
  return (r: OwnerResult) => (r.ok ? "" : r.error === "exists" ? t("owner.exists") : t("common.error"));
}

function DaysInput({ value, onChange, id }: { value: number; onChange: (n: number) => void; id: string }) {
  const { t } = useT();
  return (
    <label className="flex items-center gap-1.5 text-xs text-slate-500" htmlFor={id}>
      {t("owner.days")}
      <input
        id={id} type="number" min={1} max={3650} value={value} className="input !w-20 !py-1.5 text-center"
        onChange={(e) => onChange(Math.max(1, Math.min(3650, Number(e.target.value) || 1)))}
      />
    </label>
  );
}

function CredsBox({ c, onClose }: { c: Creds; onClose: () => void }) {
  const { t } = useT();
  return (
    <div role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm dark:border-emerald-500/40 dark:bg-emerald-500/10">
      <p className="font-semibold">{t("owner.created.t")}</p>
      <p className="mt-1 text-slate-600 dark:text-slate-300">{t("owner.created.d")}</p>
      <dl className="mt-3 space-y-1 font-mono">
        <div><dt className="inline text-slate-500">{t("common.email")}: </dt><dd className="inline">{c.email}</dd></div>
        <div><dt className="inline text-slate-500">{t("owner.temp")}: </dt><dd className="inline select-all font-bold">{c.password}</dd></div>
      </dl>
      <div className="mt-3 flex gap-2">
        <button className="btn-secondary !py-1.5" onClick={() => navigator.clipboard.writeText(`${c.email}\n${c.password}`)}><Copy size={14} />Copy</button>
        <button className="btn-ghost !py-1.5" onClick={onClose}>OK</button>
      </div>
    </div>
  );
}

export function CreateAdminForm() {
  const { t } = useT();
  const msg = useMsg();
  const [err, setErr] = useState("");
  const [creds, setCreds] = useState<Creds | null>(null);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <div className="space-y-4">
      {creds && <CredsBox c={creds} onClose={() => setCreds(null)} />}
      <form
        ref={ref} className="card grid gap-3 sm:grid-cols-2"
        action={(fd) => start(async () => {
          const r = await createAdmin(fd);
          setErr(msg(r));
          if (r.ok) { setCreds({ email: r.email, password: r.password }); ref.current?.reset(); }
        })}
      >
        <div><label className="label" htmlFor="b">{t("owner.business")}</label><input id="b" name="business" className="input" required minLength={2} maxLength={80} /></div>
        <div><label className="label" htmlFor="n">{t("owner.fullname")}</label><input id="n" name="name" className="input" required minLength={2} maxLength={80} /></div>
        <div><label className="label" htmlFor="e">{t("common.email")}</label><input id="e" name="email" type="email" className="input" required maxLength={120} /></div>
        <div><label className="label" htmlFor="p">{t("common.phone")}</label><input id="p" name="phone" type="tel" className="input" maxLength={20} /></div>
        <div className="flex flex-wrap items-end gap-3 sm:col-span-2">
          <div><label className="label" htmlFor="d">{t("owner.service.days")}</label><input id="d" name="days" type="number" min={1} max={3650} defaultValue={30} className="input !w-32" /></div>
          <button className="btn-primary" disabled={pending}><UserPlus size={16} />{t("owner.create")}</button>
        </div>
        {err && <p role="alert" className="text-sm text-rose-600 sm:col-span-2">{err}</p>}
      </form>
    </div>
  );
}

export function AdminActions({ id, status }: { id: string; status: "active" | "suspended" }) {
  const { t } = useT();
  const msg = useMsg();
  const [err, setErr] = useState("");
  const [creds, setCreds] = useState<Creds | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap justify-start gap-2">
        <button className="btn-secondary !px-3 !py-1.5" disabled={pending}
          onClick={() => start(async () => setErr(msg(await setTenantStatus(id, status === "active" ? "suspended" : "active"))))}>
          {status === "active" ? <><Ban size={14} />{t("owner.suspend")}</> : <><RotateCcw size={14} />{t("owner.activate")}</>}
        </button>
        <button className="btn-secondary !px-3 !py-1.5" disabled={pending}
          onClick={() => start(async () => { const r = await resetAdminPassword(id); setErr(msg(r)); if (r.ok) setCreds(r); })}>
          <KeyRound size={14} />{t("owner.reset")}
        </button>
        <button className="btn-danger !px-3 !py-1.5" disabled={pending} aria-label={t("common.delete")}
          onClick={() => confirm(t("owner.deleteconfirm")) && start(async () => setErr(msg(await deleteAdmin(id))))}>
          <Trash2 size={14} />
        </button>
      </div>
      {err && <p role="alert" className="text-sm text-rose-600">{err}</p>}
      {creds && <CredsBox c={creds} onClose={() => setCreds(null)} />}
    </div>
  );
}

export function RequestActions({ id }: { id: string }) {
  const { t } = useT();
  const msg = useMsg();
  const [err, setErr] = useState("");
  const [days, setDays] = useState(30);
  const [creds, setCreds] = useState<Creds | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <DaysInput id={`rd-${id}`} value={days} onChange={setDays} />
        <button className="btn-primary !px-3 !py-1.5" disabled={pending}
          onClick={() => start(async () => { const r = await approveRequest(id, days); setErr(msg(r)); if (r.ok) setCreds(r); })}>
          <Check size={14} />{t("owner.approve")}
        </button>
        <button className="btn-secondary !px-3 !py-1.5" disabled={pending}
          onClick={() => start(async () => setErr(msg(await rejectRequest(id))))}>
          <X size={14} />{t("owner.reject")}
        </button>
      </div>
      {err && <p role="alert" className="text-right text-sm text-rose-600">{err}</p>}
      {creds && <CredsBox c={creds} onClose={() => setCreds(null)} />}
    </div>
  );
}

/** One action with its OWN days input (so "Set period" and "Add days" never share a value). */
function DaysAction({ id, label, icon: Icon, primary, pending, onRun }: {
  id: string; label: string; icon: React.ComponentType<{ size?: number }>; primary?: boolean; pending: boolean; onRun: (days: number) => void;
}) {
  const [days, setDays] = useState(30);
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/50">
      <input
        id={id} type="number" min={1} max={3650} value={days} aria-label={`${label} - days`}
        className="input !w-16 !rounded-lg !py-1.5 text-center"
        onChange={(e) => setDays(Math.max(1, Math.min(3650, Number(e.target.value) || 1)))}
      />
      <button className={(primary ? "btn-primary" : "btn-secondary") + " !rounded-lg !px-3 !py-1.5"} disabled={pending} onClick={() => onRun(days)}>
        <Icon size={14} />{label}
      </button>
    </div>
  );
}

/** Per-store controls. `state` comes from the server (pending / active / expired / suspended / rejected). */
export function StoreActions({ id, state }: { id: string; state: "pending" | "active" | "expired" | "suspended" | "rejected" }) {
  const { t } = useT();
  const msg = useMsg();
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<OwnerResult>) => start(async () => setErr(msg(await fn())));
  const live = state === "active" || state === "expired";
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {state === "pending" && (
          <>
            <DaysAction id={`ap-${id}`} label={t("owner.store.approve")} icon={Check} primary pending={pending} onRun={(d) => run(() => approveStore(id, d))} />
            <button className="btn-secondary !px-3 !py-2" disabled={pending} onClick={() => run(() => rejectStore(id))}><X size={14} />{t("owner.reject")}</button>
          </>
        )}
        {live && (
          <>
            <DaysAction id={`sp-${id}`} label={t("owner.setperiod")} icon={CalendarClock} pending={pending} onRun={(d) => run(() => setStorePeriod(id, d))} />
            <DaysAction id={`ad-${id}`} label={t("owner.addtime")} icon={CalendarPlus} pending={pending} onRun={(d) => run(() => extendStore(id, d))} />
          </>
        )}
        {state === "active" && (
          <button className="btn-secondary !px-3 !py-2" disabled={pending} onClick={() => run(() => setStoreStatus(id, "suspended"))}><Ban size={14} />{t("owner.suspend")}</button>
        )}
        {state === "suspended" && (
          <button className="btn-secondary !px-3 !py-2" disabled={pending} onClick={() => run(() => setStoreStatus(id, "active"))}><RotateCcw size={14} />{t("owner.activate")}</button>
        )}
        <button className="btn-danger !px-3 !py-2" disabled={pending} aria-label={t("common.delete")}
          onClick={() => confirm(t("owner.store.deleteconfirm")) && run(() => deleteStore(id))}><Trash2 size={14} /></button>
      </div>
      {err && <p role="alert" className="text-sm text-rose-600 sm:text-right">{err}</p>}
    </div>
  );
}
