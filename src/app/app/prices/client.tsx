"use client";
import { useState, useTransition } from "react";
import { Save, Search } from "lucide-react";
import { useT } from "@/i18n/provider";
import { savePrices } from "../actions";

type Row = { id: string; name: string; unit: string; price: string; state: "never" | "updated" | "stale" };

export function PriceTable({ rows }: { rows: Row[] }) {
  const { t } = useT();
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.id, r.price])));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const shown = rows.filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()));

  const save = () => {
    const entries = rows
      .filter((r) => vals[r.id] !== "" && vals[r.id] !== r.price && Number.isFinite(Number(vals[r.id])))
      .map((r) => ({ id: r.id, price: Number(vals[r.id]) }));
    start(async () => {
      const r = entries.length ? await savePrices(entries) : { ok: true as const };
      setMsg(r.ok ? { ok: true, text: t("prices.saved") } : { ok: false, text: t("common.error") });
    });
  };

  return (
    <>
      <div className="relative mb-4 sm:w-72">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} placeholder={t("common.search.ph")} aria-label={t("common.search")} className="input !pl-10" />
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>{t("common.name")}</th><th>{t("prod.price")}</th><th>{t("common.status")}</th></tr></thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={3} className="py-8 text-center text-slate-500">{t("common.noresults")}</td></tr>}
            {shown.map((r) => (
              <tr key={r.id}>
                <td className="font-medium">{r.name}<span className="ml-1 text-slate-500">/ {r.unit}</span></td>
                <td className="w-48">
                  <input
                    type="number" step="0.01" min="0" max="99999999" inputMode="decimal" className="input"
                    value={vals[r.id] ?? ""} aria-label={`${r.name} ${t("prod.price")}`}
                    onChange={(e) => setVals((v) => ({ ...v, [r.id]: e.target.value }))}
                  />
                </td>
                <td>
                  {r.state === "updated" && <span className="badge-green">{t("prices.updated")}</span>}
                  {r.state === "stale" && <span className="badge-amber">{t("prices.stale")}</span>}
                  {r.state === "never" && <span className="badge-slate">{t("prices.never")}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <button className="btn-primary" onClick={save} disabled={pending}><Save size={16} />{t("prices.saveall")}</button>
        {msg && <p role="status" className={msg.ok ? "text-sm text-emerald-700 dark:text-emerald-300" : "text-sm text-rose-600"}>{msg.text}</p>}
      </div>
    </>
  );
}
