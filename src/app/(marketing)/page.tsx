import Link from "next/link";
import { ArrowRight, Sparkles, TrendingUp, CheckCheck } from "lucide-react";
import { getT } from "@/i18n";
import { FeatureGrid, PageHead, CtaBand } from "@/components/sections";
import { Reveal } from "@/components/reveal";
import { todayLabel, formatPrice } from "@/lib/message";
import { APP_NAME } from "@/lib/config";

const sample = [
  { name: "Rice", unit: "kg", price: 52 },
  { name: "Sugar", unit: "kg", price: 44 },
  { name: "Mustard Oil", unit: "litre", price: 168.5 },
];
const delay = ["[animation-delay:500ms]", "[animation-delay:700ms]", "[animation-delay:900ms]"];

export default async function Home() {
  const { t } = await getT();
  return (
    <>
      <section className="relative overflow-hidden">

        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-14 md:grid-cols-2 md:py-24">
          <div>
            <span className="badge animate-fade-up bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
              <Sparkles size={14} className="mr-1" />{t("home.badge")}
            </span>
            <h1 className="mt-5 animate-fade-up text-4xl font-extrabold leading-[1.15] [animation-delay:100ms] sm:text-5xl lg:text-6xl">{t("home.title")}</h1>
            <p className="mt-5 animate-fade-up text-lg text-slate-600 [animation-delay:200ms] dark:text-slate-400">{t("home.sub")}</p>
            <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:300ms]">
              <Link href="/contact" className="btn-primary !px-6 !py-3">{t("home.cta1")} <ArrowRight size={16} /></Link>
              <Link href="/how-it-works" className="btn-secondary !px-6 !py-3">{t("home.cta2")}</Link>
            </div>
            <p className="mt-6 animate-fade-up text-sm text-slate-500 [animation-delay:400ms]">{t("home.trust")}</p>
          </div>

          {/* animated WhatsApp-style preview */}
          <div className="relative mx-auto my-10 w-full max-w-sm animate-float-slow md:my-0">
            <div className="absolute -left-3 -top-9 z-10 hidden animate-float items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold shadow-float sm:flex dark:border-slate-700 dark:bg-slate-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><TrendingUp size={14} /></span>
              ₹52/kg
            </div>
            <div className="absolute -bottom-9 -right-3 z-10 hidden animate-float items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold shadow-float [animation-delay:-3s] sm:flex dark:border-slate-700 dark:bg-slate-900">
              <CheckCheck size={16} className="text-sky-500" />24 sent
            </div>
            <div className="rounded-3xl border border-slate-200 bg-[#e7f5ee] p-4 shadow-float dark:border-slate-800 dark:bg-slate-900">
              <div className="ml-auto max-w-[92%] rounded-2xl rounded-tr-sm bg-[#d9fdd3] p-4 text-sm leading-relaxed text-slate-800 shadow dark:bg-emerald-900/60 dark:text-emerald-50">
                <p className="animate-pop-in font-semibold [animation-delay:300ms]">📅 Today&apos;s Rates – {todayLabel()}</p>
                {sample.map((s, i) => (
                  <p key={s.name} className={`animate-pop-in ${delay[i]}`}>{s.name} – ₹{formatPrice(s.price)}/{s.unit}</p>
                ))}
                <p className="animate-pop-in text-slate-600 [animation-delay:1100ms] dark:text-emerald-100/80">- Jain Store powered by {APP_NAME}</p>
                <p className="mt-1 flex justify-end text-sky-500"><CheckCheck size={16} /></p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-10">
        <Reveal><PageHead title={t("feat.title")} sub={t("feat.sub")} /></Reveal>
        <FeatureGrid />
      </section>

      <section className="mx-auto max-w-4xl px-4 pt-24 text-center">
        <Reveal>
          <h2 className="text-3xl font-extrabold sm:text-4xl">{t("home.price.t")}</h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">{t("home.price.d")}</p>
          <p className="mt-8 text-sm font-semibold uppercase tracking-widest text-slate-500">{t("price.tiers.t")}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:gap-5">
            <span className="gradient-text text-4xl font-extrabold leading-none tracking-tight min-[380px]:text-5xl sm:text-7xl">₹500</span>
            <ArrowRight className="h-6 w-6 shrink-0 text-slate-400 min-[380px]:h-8 min-[380px]:w-8 sm:h-10 sm:w-10" aria-hidden="true" />
            <span className="text-4xl font-extrabold leading-none tracking-tight text-emerald-600 min-[380px]:text-5xl sm:text-7xl dark:text-emerald-400">₹400</span>
          </div>
          <p className="mt-3 text-slate-500">{t("price.per")}</p>
          <Link href="/pricing" className="btn-secondary mt-6">{t("nav.pricing")} <ArrowRight size={16} /></Link>
        </Reveal>
      </section>

      <CtaBand />
    </>
  );
}
