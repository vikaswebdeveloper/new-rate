import type { Metadata } from "next";
import { Database, KeyRound, Lock, ShieldCheck, UserCog, Smartphone } from "lucide-react";
import { getT } from "@/i18n";
import { PageHead, CtaBand } from "@/components/sections";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = { title: "Security" };

const items = [
  { k: "1", i: Database }, { k: "2", i: KeyRound }, { k: "3", i: Lock },
  { k: "4", i: ShieldCheck }, { k: "5", i: UserCog }, { k: "6", i: Smartphone },
] as const;

export default async function Page() {
  const { t } = await getT();
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <PageHead title={t("security.title")} sub={t("security.sub")} />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ k, i: Icon }, n) => (
          <Reveal key={k} delay={(n % 3) as 0 | 1 | 2}>
            <div className="card card-hover h-full">
              <span className="flex shrink-0 h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"><Icon size={22} /></span>
              <h3 className="mt-4 font-semibold">{t(`security.${k}.t`)}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t(`security.${k}.d`)}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <CtaBand />
    </section>
  );
}
