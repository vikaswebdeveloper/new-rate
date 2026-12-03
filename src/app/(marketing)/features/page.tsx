import type { Metadata } from "next";
import { Check } from "lucide-react";
import { getT } from "@/i18n";
import { content } from "@/i18n/content";
import { PageHead, CtaBand, iconMap } from "@/components/sections";
import { Reveal } from "@/components/reveal";
import { PricesMock, SendMock, SecureMock } from "@/components/mocks";

export const metadata: Metadata = { title: "Features" };

const mocks = [PricesMock, SendMock, SecureMock];

export default async function Page() {
  const { lang } = await getT();
  const f = content[lang].features;
  return (
    <>
      <section className="relative overflow-hidden px-4 pb-6 pt-14">
        <PageHead title={f.title} sub={f.sub} />
        <div className="mx-auto mt-10 grid max-w-4xl animate-fade-up grid-cols-2 gap-4 [animation-delay:200ms] sm:grid-cols-4">
          {f.facts.map((x) => (
            <div key={x.l} className="card text-center !p-5">
              <p className="gradient-text text-3xl font-extrabold">{x.v}</p>
              <p className="mt-1 text-xs text-slate-500">{x.l}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <Reveal><h2 className="text-center text-2xl font-extrabold sm:text-3xl">{f.gridTitle}</h2></Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {f.grid.map((g, n) => {
            const Icon = iconMap[g.icon];
            return (
              <Reveal key={g.t} delay={(n % 3) as 0 | 1 | 2}>
                <div className="card card-hover group h-full">
                  <span className="flex shrink-0 h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-lg shadow-brand-500/30 transition duration-300 group-hover:rotate-6 group-hover:scale-110"><Icon size={22} /></span>
                  <h3 className="mt-5 text-lg font-semibold">{g.t}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{g.d}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-24 px-4 pt-28">
        {f.showcase.map((s, i) => {
          const Mock = mocks[i];
          return (
            <div key={s.t} className="grid items-center gap-10 md:grid-cols-2">
              <Reveal className={i % 2 ? "md:order-2" : ""}>
                <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">{s.tag}</span>
                <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">{s.t}</h2>
                <p className="mt-3 text-slate-600 dark:text-slate-400">{s.d}</p>
                <ul className="mt-6 space-y-3">
                  {s.points.map((p) => (
                    <li key={p} className="flex items-start gap-3 text-sm">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"><Check size={12} strokeWidth={3} /></span>
                      {p}
                    </li>
                  ))}
                </ul>
              </Reveal>
              <Reveal delay={1}><div className="animate-float-slow"><Mock /></div></Reveal>
            </div>
          );
        })}
      </section>

      <CtaBand />
    </>
  );
}
