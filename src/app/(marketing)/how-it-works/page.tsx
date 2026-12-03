import type { Metadata } from "next";
import { Lightbulb, Sunrise } from "lucide-react";
import { getT } from "@/i18n";
import { content } from "@/i18n/content";
import { PageHead, CtaBand } from "@/components/sections";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = { title: "How it works" };

export default async function Page() {
  const { lang } = await getT();
  const h = content[lang].how;
  return (
    <>
      <section className="relative overflow-hidden px-4 pb-6 pt-14">
        <PageHead title={h.title} sub={h.sub} />
      </section>

      <section className="mx-auto max-w-3xl px-4 pt-14">
        <ol className="relative space-y-8 border-l-2 border-dashed border-brand-300 pl-8 dark:border-brand-500/40">
          {h.steps.map((s, i) => (
            <li key={s.t} className="relative">
              <span className="absolute -left-[3.15rem] top-1 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-accent-500 text-sm font-bold text-white shadow-lg shadow-brand-500/30 ring-4 ring-slate-50 dark:ring-slate-950">{i + 1}</span>
              <Reveal>
                <div className="card card-hover">
                  <h2 className="text-xl font-bold">{s.t}</h2>
                  <p className="mt-2 text-slate-600 dark:text-slate-400">{s.d}</p>
                  <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                    <Lightbulb size={16} className="mt-0.5 shrink-0" /><span><strong>{h.tipLabel}:</strong> {s.tip}</span>
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-28">
        <Reveal>
          <div className="text-center">
            <span className="mx-auto flex shrink-0 h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300"><Sunrise /></span>
            <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">{h.dayTitle}</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">{h.daySub}</p>
          </div>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {h.day.map((d, i) => (
            <Reveal key={d.t} delay={i as 0 | 1 | 2}>
              <div className="card card-hover h-full text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-brand-600 dark:text-brand-300">{d.time}</p>
                <h3 className="mt-2 text-lg font-semibold">{d.t}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{d.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
