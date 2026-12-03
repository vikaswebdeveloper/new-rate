import { Check, CheckCheck, Lock, ShieldCheck, Store } from "lucide-react";
import { APP_NAME } from "@/lib/config";

/** Small static UI illustrations used on the Features page. Demo data only. */

const frame = "relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-float dark:border-slate-800 dark:bg-slate-900";

export function PricesMock() {
  const rows = [
    { n: "Rice", p: "52", s: "updated" }, { n: "Sugar", p: "44", s: "updated" },
    { n: "Wheat Flour", p: "38", s: "stale" }, { n: "Mustard Oil", p: "168.5", s: "updated" },
  ];
  return (
    <div className={frame} aria-hidden="true">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold">Today&apos;s prices</p>
        <span className="rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">Save prices</span>
      </div>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.n} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
            <span className="flex-1 font-medium">{r.n}</span>
            <span className="rounded-lg bg-slate-100 px-3 py-1 font-semibold tabular-nums dark:bg-slate-800">₹{r.p}</span>
            {r.s === "updated" ? <span className="badge-green">Updated</span> : <span className="badge-amber">Not today</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SendMock() {
  const people = [
    { n: "Ramesh Traders", d: true }, { n: "Sharma Kirana", d: true }, { n: "Gupta Stores", d: false }, { n: "Mehta & Sons", d: false },
  ];
  return (
    <div className={frame} aria-hidden="true">
      <div className="flex items-center justify-between text-sm">
        <p className="font-semibold">Sending queue</p><p className="text-slate-500">3 of 4</p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-brand-600 to-accent-500" />
      </div>
      <ul className="mt-4 space-y-2">
        {people.map((p) => (
          <li key={p.n} className="flex items-center gap-3 text-sm">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full ${p.d ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15" : "bg-slate-100 text-slate-400 dark:bg-slate-800"}`}>
              {p.d ? <Check size={14} strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>
            <span className="flex-1">{p.n}</span>
            {p.d && <CheckCheck size={16} className="text-sky-500" />}
          </li>
        ))}
      </ul>
      <div className="mt-4 rounded-xl bg-[#d9fdd3] p-3 text-xs leading-relaxed text-slate-800 dark:bg-emerald-900/60 dark:text-emerald-50">
        <p className="font-semibold">📅 Today&apos;s Rates</p>
        <p>Rice – ₹52/kg</p>
        <p className="text-slate-600 dark:text-emerald-100/80">- Jain Store powered by {APP_NAME}</p>
      </div>
    </div>
  );
}

export function SecureMock() {
  return (
    <div className={`${frame} flex flex-col items-center gap-4 py-8`} aria-hidden="true">
      <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent-500 text-white">
        <ShieldCheck size={32} />
        <span className="absolute inset-0 rounded-2xl bg-brand-500/40 animate-ring" />
      </span>
      <div className="grid w-full grid-cols-3 gap-3">
        {["Store A", "Store B", "Store C"].map((s) => (
          <div key={s} className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 p-3 text-xs font-medium dark:border-slate-700">
            <Store size={20} className="text-brand-500" />{s}
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-300"><Lock size={12} />isolated</span>
          </div>
        ))}
      </div>
    </div>
  );
}
