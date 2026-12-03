"use client";
import { useRef, useState, useTransition } from "react";
import { Plus, Trash2, Save } from "lucide-react";
import { useT } from "@/i18n/provider";
import { addProduct, updateProduct, deleteProduct, type Result } from "../actions";

function useErr() {
  const { t } = useT();
  return (r: Result) => (r.ok ? "" : r.error === "dup" ? t("prod.dup") : t("common.error"));
}

export function AddProduct() {
  const { t } = useT();
  const err = useErr();
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      className="card grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
      action={(fd) => start(async () => {
        const r = await addProduct(fd);
        setMsg(err(r));
        if (r.ok) ref.current?.reset();
      })}
    >
      <h2 className="text-base font-semibold sm:col-span-4">{t("prod.add")}</h2>
      <div><label className="label" htmlFor="pn">{t("prod.name")}</label><input id="pn" name="name" className="input" required maxLength={80} /></div>
      <div><label className="label" htmlFor="pu">{t("prod.unit")}</label><input id="pu" name="unit" className="input" required maxLength={20} defaultValue="kg" /></div>
      <div><label className="label" htmlFor="pp">{t("prod.price")}</label><input id="pp" name="price" type="number" step="0.01" min="0" max="99999999" inputMode="decimal" className="input" /></div>
      <button className="btn-primary" disabled={pending}><Plus size={16} />{t("common.add")}</button>
      {msg && <p role="alert" className="text-sm text-rose-600 sm:col-span-4">{msg}</p>}
    </form>
  );
}

export function ProductRow({ p }: { p: { id: string; name: string; unit: string; price: string } }) {
  const { t } = useT();
  const err = useErr();
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="grid grid-cols-1 items-center gap-2 px-4 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_5.75rem] sm:gap-3"
      action={(fd) => start(async () => setMsg(err(await updateProduct(p.id, fd))))}
    >
      <input name="name" defaultValue={p.name} className="input" required maxLength={80} aria-label={t("prod.name")} placeholder={t("prod.name")} />
      <input name="unit" defaultValue={p.unit} className="input" required maxLength={20} aria-label={t("prod.unit")} placeholder={t("prod.unit")} />
      <input name="price" type="number" step="0.01" min="0" max="99999999" inputMode="decimal" defaultValue={p.price} className="input" aria-label={t("prod.price")} placeholder={t("prod.price")} />
      <div className="flex justify-end gap-2">
        <button className="btn-secondary !h-10 !w-10 !p-0" disabled={pending} aria-label={t("common.save")} title={t("common.save")}><Save size={16} /></button>
        <button
          type="button" className="btn-danger !h-10 !w-10 !p-0" disabled={pending} aria-label={t("common.delete")} title={t("common.delete")}
          onClick={() => confirm(t("common.confirm")) && start(async () => setMsg(err(await deleteProduct(p.id))))}
        ><Trash2 size={16} /></button>
      </div>
      {msg && <p role="alert" className="text-sm text-rose-600 sm:col-span-4">{msg}</p>}
    </form>
  );
}
