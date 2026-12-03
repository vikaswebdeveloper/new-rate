import Link from "next/link";
import { Package, History, Users, Send, ScrollText, ShieldCheck, Languages, Moon, Smartphone, Plus, MessageCircleQuestion, type LucideIcon } from "lucide-react";
import { getT } from "@/i18n";
import { content, type IconKey } from "@/i18n/content";
import { Reveal } from "@/components/reveal";

export const iconMap: Record<IconKey, LucideIcon> = {
  package: Package, history: History, users: Users, send: Send, log: ScrollText,
  shield: ShieldCheck, languages: Languages, moon: Moon, phone: Smartphone,
};

export function PageHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-3xl text-center animate-fade-up">
      <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">{title}</h1>
      {sub && <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">{sub}</p>}
    </div>
  );
}

/** One fixed, page-wide animated backdrop (used once in the layout) so the background never has seams. */
export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="grid-bg absolute inset-0" />
      <div className="absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(closest-side,rgb(99_102_241/0.26),transparent)] will-change-transform animate-blob dark:bg-[radial-gradient(closest-side,rgb(79_70_229/0.30),transparent)]" />
      <div className="absolute -right-40 top-1/4 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(closest-side,rgb(45_212_191/0.24),transparent)] will-change-transform animate-blob [animation-delay:-7s] dark:bg-[radial-gradient(closest-side,rgb(20_184_166/0.20),transparent)]" />
    </div>
  );
}

/** Home page: six highlights. */
export async function FeatureGrid() {
  const { t } = await getT();
  const items = [
    { i: Package, k: "1" }, { i: Users, k: "2" }, { i: Send, k: "3" },
    { i: ShieldCheck, k: "4" }, { i: Languages, k: "5" }, { i: Moon, k: "6" },
  ] as const;
  return (
    <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ i: Icon, k }, n) => (
        <Reveal key={k} delay={(n % 3) as 0 | 1 | 2}>
          <div className="card card-hover group h-full">
            <span className="flex shrink-0 h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-lg shadow-brand-500/30 transition duration-300 group-hover:rotate-6 group-hover:scale-110">
              <Icon size={22} />
            </span>
            <h3 className="mt-5 text-lg font-semibold">{t(`feat.${k}.t`)}</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t(`feat.${k}.d`)}</p>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

/** FAQ category chips (jump links). */
export async function FaqNav() {
  const { lang } = await getT();
  return (
    <nav aria-label="FAQ" className="mt-8 flex flex-wrap justify-center gap-2 animate-fade-up [animation-delay:150ms]">
      {content[lang].faq.groups.map((g) => (
        <a key={g.id} href={`#${g.id}`} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 transition hover:border-brand-400 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-brand-300">
          {g.name}
        </a>
      ))}
    </nav>
  );
}

/** FAQ, grouped. `only` limits which groups are shown. */
export async function Faq({ only }: { only?: string[] }) {
  const { lang } = await getT();
  const groups = content[lang].faq.groups.filter((g) => !only || only.includes(g.id));
  return (
    <div className="mx-auto mt-10 max-w-3xl space-y-12">
      {groups.map((g) => (
        <section key={g.id} id={g.id} className="scroll-mt-28">
          <Reveal><h2 className="mb-4 text-xl font-bold">{g.name}</h2></Reveal>
          <div className="space-y-3">
            {g.items.map((it, n) => (
              <Reveal key={it.q} delay={(n % 3) as 0 | 1 | 2}>
                <details className="card group !p-5 transition open:border-brand-300 open:shadow-float dark:open:border-brand-500/50">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold marker:hidden">
                    {it.q}
                    <Plus size={18} className="shrink-0 text-brand-600 transition-transform duration-300 group-open:rotate-45" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{it.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export async function StillQuestions() {
  const { lang } = await getT();
  const f = content[lang].faq;
  return (
    <Reveal>
      <div className="card card-hover mx-auto mt-14 flex max-w-3xl flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white"><MessageCircleQuestion /></span>
        <div className="flex-1"><p className="font-semibold">{f.stillT}</p><p className="text-sm text-slate-500">{f.stillD}</p></div>
        <Link href="/contact" className="btn-primary">{f.stillCta}</Link>
      </div>
    </Reveal>
  );
}

export async function CtaBand() {
  const { t } = await getT();
  return (
    <Reveal>
      <div className="relative mx-auto mt-24 max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-accent-600 px-6 py-14 text-center text-white shadow-float">
        <div className="absolute -left-10 -top-10 h-48 w-48 rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.18),transparent)] animate-blob" />
        <div className="absolute -bottom-12 -right-8 h-56 w-56 rounded-full bg-[radial-gradient(closest-side,rgb(45_212_191/0.35),transparent)] animate-blob" />
        <h2 className="relative text-2xl font-extrabold !text-white sm:text-4xl">{t("home.cta.t")}</h2>
        <p className="relative mx-auto mt-3 max-w-xl text-white/85">{t("home.cta.d")}</p>
        <Link href="/contact" className="btn relative mt-8 bg-white !px-6 !py-3 text-brand-700 hover:bg-brand-50">{t("nav.request")}</Link>
      </div>
    </Reveal>
  );
}
