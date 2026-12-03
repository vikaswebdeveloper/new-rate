import { CheckCircle2 } from "lucide-react";
import { getT } from "@/i18n";
import type { Key } from "@/i18n/en";
import { PageHead } from "@/components/sections";
import { Reveal } from "@/components/reveal";

/** Shared layout for Privacy / Terms / Cookies. */
export async function LegalPage({ title, sub, items }: { title: Key; sub: Key; items: Key[] }) {
  const { t } = await getT();
  return (
    <article className="mx-auto max-w-3xl px-4 py-14">
      <PageHead title={t(title)} sub={t(sub)} />
      <p className="mt-3 text-center text-xs text-slate-500">{t("legal.updated")}</p>
      <ul className="mt-10 space-y-4">
        {items.map((k, i) => (
          <Reveal key={k} delay={(i % 3) as 0 | 1 | 2}>
            <li className="card flex gap-3 !p-5">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-accent-500" />
              <p className="text-slate-700 dark:text-slate-300">{t(k)}</p>
            </li>
          </Reveal>
        ))}
      </ul>
    </article>
  );
}
