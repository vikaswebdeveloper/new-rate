"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Check } from "lucide-react";
import { useT } from "@/i18n/provider";
import { addStore, selectStore } from "../actions";

export function AddStoreForm() {
  const { t } = useT();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      className="card grid gap-3 sm:grid-cols-[1.5fr_1fr_auto] sm:items-end"
      action={(fd) => start(async () => {
        const r = await addStore(fd);
        if (r.ok) { setMsg({ ok: true, text: t("store.added") }); ref.current?.reset(); }
        else setMsg({ ok: false, text: r.error === "dup" ? t("store.dup") : r.error === "limit" ? t("store.limit") : t("common.error") });
      })}
    >
      <p className="text-sm text-slate-500 sm:col-span-3">{t("store.add.d")}</p>
      <div><label className="label" htmlFor="sn">{t("store.name")}</label><input id="sn" name="name" className="input" required minLength={2} maxLength={80} /></div>
      <div><label className="label" htmlFor="sc">{t("store.city")}</label><input id="sc" name="city" className="input" maxLength={60} /></div>
      <button className="btn-primary" disabled={pending}><Plus size={16} />{t("store.submit")}</button>
      {msg && <p role="status" className={`text-sm sm:col-span-3 ${msg.ok ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600"}`}>{msg.text}</p>}
    </form>
  );
}

export function UseStoreButton({ id }: { id: string }) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button className="btn-secondary !py-1.5" disabled={pending} onClick={() => start(async () => { const r = await selectStore(id); if (r.ok) router.refresh(); })}>
      <Check size={14} />{t("store.use")}
    </button>
  );
}
