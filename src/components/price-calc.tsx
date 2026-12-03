"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, TrendingDown } from "lucide-react";
import clsx from "clsx";
import { useT } from "@/i18n/provider";
import type { Key } from "@/i18n/en";
import { BASE_PRICE, TIERS, priceFor, tierPrice, inr, tierLabel } from "@/lib/pricing";

const features: Key[] = ["price.f1", "price.f2", "price.f3", "price.f4", "price.f5", "price.f6"];

export function PricingBoard() {
  const { t } = useT();
  const [stores, setStores] = useState(3);
  const set = (n: number) => setStores(Math.min(50, Math.max(1, Math.round(n) || 1)));
  const p = priceFor(stores);

  return (
    <div className="mt-12 space-y-8">
      {/* tiers */}
      <div>
        <h2 className="text-center text-xl font-bold">{t("price.tiers.t")}</h2>
        <p className="mt-1 text-center text-sm text-slate-500">{t("price.tiers.d")}</p>
        <div className="mx-auto mt-6 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => {
            const active = p.tier === tier;
            return (
              <button
                key={tier.min} type="button" onClick={() => set(tier.min)} aria-pressed={active}
                className={clsx(
                  "card card-hover relative text-left transition",
                  active && "!border-brand-500 ring-2 ring-brand-500/30",
                )}
              >
                {tier.off > 0 && (
                  <span className="absolute right-4 top-4 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    {tier.off}% {t("price.off")}
                  </span>
                )}
                <p className="text-sm font-medium text-slate-500">{tierLabel(tier)} {t("price.tier.stores")}</p>
                <p className="mt-2 text-4xl font-extrabold tracking-tight">₹{tierPrice(tier.off)}</p>
                <p className="text-sm text-slate-500">{t("price.each")} / {t("price.per").split("/").pop()?.trim()}</p>
                {tier.off > 0 && <p className="mt-1 text-xs text-slate-400 line-through">₹{BASE_PRICE}</p>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
        {/* what is included */}
        <div className="card relative overflow-hidden">
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(closest-side,rgb(99_102_241/0.18),transparent)]" />
          <p className="relative text-sm font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-300">{t("price.plan")}</p>
          <p className="relative mt-2 text-sm text-slate-600 dark:text-slate-400">{t("price.plan.d")}</p>
          <ul className="relative mt-5 space-y-3 text-sm">
            {features.map((k) => (
              <li key={k} className="flex items-center gap-3">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"><Check size={12} strokeWidth={3} /></span>
                {t(k)}
              </li>
            ))}
          </ul>
          <Link href="/contact" className="btn-primary relative mt-7 w-full !py-3">{t("price.cta")}</Link>
        </div>

        {/* calculator */}
        <div className="card">
          <h2 className="text-xl font-bold">{t("price.calc.t")}</h2>
          <p className="mt-5 text-sm font-medium text-slate-600 dark:text-slate-400">{t("price.calc.stores")}</p>
          <div className="mt-2 flex items-center gap-3">
            <button type="button" className="btn-secondary !h-10 !w-10 !p-0" aria-label="−" onClick={() => set(stores - 1)}><Minus size={16} /></button>
            <output className="w-16 text-center text-3xl font-extrabold tabular-nums">{stores}</output>
            <button type="button" className="btn-secondary !h-10 !w-10 !p-0" aria-label="+" onClick={() => set(stores + 1)}><Plus size={16} /></button>
          </div>
          <input
            type="range" min={1} max={50} value={stores} onChange={(e) => set(Number(e.target.value))}
            aria-label={t("price.calc.stores")} className="mt-4 w-full accent-brand-600"
          />
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">{t("price.calc.per")}</dt><dd className="font-semibold">₹{p.per}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">{t("price.calc.disc")}</dt><dd className="font-semibold text-emerald-600 dark:text-emerald-300">{p.tier.off}%</dd></div>
            {p.saved > 0 && (
              <div className="flex justify-between"><dt className="text-slate-500">{t("price.calc.save")}</dt>
                <dd className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-300"><TrendingDown size={14} />₹{inr(p.saved)}</dd></div>
            )}
          </dl>
          <div className="mt-4 rounded-2xl bg-gradient-to-br from-brand-50 to-accent-400/10 p-5 dark:from-brand-500/10 dark:to-accent-500/10">
            <p className="text-sm font-medium">{t("price.calc.total")}</p>
            <p key={p.total} className="gradient-text mt-1 text-5xl font-extrabold tabular-nums animate-pop-in">₹{inr(p.total)}</p>
          </div>
          <p className="mt-4 text-xs text-slate-500">{t("price.calc.more")}</p>
          <p className="mt-1 text-xs text-slate-500">{t("price.note")}</p>
        </div>
      </div>
    </div>
  );
}
