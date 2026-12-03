"use client";
import { useRef, useState, useTransition } from "react";
import { Plus, Trash2, Save, Upload } from "lucide-react";
import { useT } from "@/i18n/provider";
import { addCustomer, updateCustomer, deleteCustomer, importCustomers, type Result } from "../actions";

function useErr() {
  const { t } = useT();
  return (r: Result) => (r.ok ? "" : r.error === "dup" ? t("cust.dup") : r.error === "invalid" ? t("cust.badphone") : t("common.error"));
}

export function AddCustomer() {
  const { t } = useT();
  const err = useErr();
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      className="card grid grid-cols-1 content-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
      action={(fd) => start(async () => {
        const r = await addCustomer(fd);
        setMsg(err(r));
        if (r.ok) ref.current?.reset();
      })}
    >
      <h2 className="text-base font-semibold sm:col-span-4">{t("cust.add")}</h2>
      <div><label className="label" htmlFor="cn">{t("common.name")}</label><input id="cn" name="name" className="input" required maxLength={80} /></div>
      <div><label className="label" htmlFor="cp">{t("common.phone")}</label><input id="cp" name="phone" type="tel" className="input" required maxLength={20} placeholder="98765 43210" /></div>
      <div><label className="label" htmlFor="ct">{t("cust.tags")}</label><input id="ct" name="tags" className="input" maxLength={120} placeholder={t("cust.tags.ph")} /></div>
      <button className="btn-primary" disabled={pending}><Plus size={16} />{t("common.add")}</button>
      {msg && <p role="alert" className="text-sm text-rose-600 sm:col-span-4">{msg}</p>}
    </form>
  );
}

export function ImportCsv() {
  const { t } = useT();
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="card">
      <h2 className="text-base font-semibold">{t("cust.import")}</h2>
      <p className="mt-1 text-xs text-slate-500">{t("cust.import.hint")}</p>
      <label className="btn-secondary mt-3 cursor-pointer">
        <Upload size={16} />{t("cust.import")}
        <input
          type="file" accept=".csv,text/csv,text/plain" className="sr-only" disabled={pending}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f || f.size > 200_000) return setMsg(t("common.error"));
            f.text().then((text) => start(async () => {
              const r = await importCustomers(text);
              setMsg(r.ok ? `${t("cust.imported")}: ${r.imported ?? 0}, ${t("cust.skipped")}: ${r.skipped ?? 0}` : t("common.error"));
            }));
          }}
        />
      </label>
      {msg && <p role="status" className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">{msg}</p>}
    </div>
  );
}

export function CustomerRow({ c }: { c: { id: string; name: string; phone: string; tags: string[] } }) {
  const { t } = useT();
  const err = useErr();
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="grid grid-cols-1 items-center gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_5.75rem] sm:gap-3"
      action={(fd) => start(async () => setMsg(err(await updateCustomer(c.id, fd))))}
    >
      <input name="name" defaultValue={c.name} className="input" required maxLength={80} aria-label={t("common.name")} placeholder={t("common.name")} />
      <input name="phone" defaultValue={c.phone} className="input" required maxLength={20} aria-label={t("common.phone")} placeholder={t("common.phone")} inputMode="tel" />
      <input name="tags" defaultValue={c.tags.join(", ")} className="input" maxLength={120} aria-label={t("cust.tags")} placeholder={t("cust.tags.ph")} />
      <div className="flex justify-end gap-2">
        <button className="btn-secondary !h-10 !w-10 !p-0" disabled={pending} aria-label={t("common.save")} title={t("common.save")}><Save size={16} /></button>
        <button
          type="button" className="btn-danger !h-10 !w-10 !p-0" disabled={pending} aria-label={t("common.delete")} title={t("common.delete")}
          onClick={() => confirm(t("common.confirm")) && start(async () => setMsg(err(await deleteCustomer(c.id))))}
        ><Trash2 size={16} /></button>
      </div>
      {msg && <p role="alert" className="text-sm text-rose-600 sm:col-span-4">{msg}</p>}
    </form>
  );
}
