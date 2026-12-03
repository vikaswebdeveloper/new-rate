import type { Metadata } from "next";
import { Mail, ShieldCheck } from "lucide-react";
import { getT } from "@/i18n";
import { PageHead } from "@/components/sections";
import { CONTACT_EMAIL } from "@/lib/config";
import { ContactForm } from "./form";

export const metadata: Metadata = { title: "Contact us" };

export default async function Page() {
  const { t } = await getT();
  return (
    <section className="mx-auto max-w-5xl px-4 py-14">
      <PageHead title={t("contact.title")} sub={t("contact.sub")} />
      <div className="mt-12 grid gap-6 md:grid-cols-[1.6fr_1fr]">
        <div className="animate-fade-up [animation-delay:150ms]"><ContactForm /></div>
        <aside className="animate-fade-up space-y-4 [animation-delay:250ms]">
          <a href={`mailto:${CONTACT_EMAIL}`} className="card card-hover flex items-center gap-4">
            <span className="flex shrink-0 h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><Mail size={20} /></span>
            <div className="min-w-0"><p className="font-semibold">{t("contact.mail")}</p><p className="truncate text-sm text-slate-500">{CONTACT_EMAIL}</p></div>
          </a>
          <div className="card flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"><ShieldCheck size={20} /></span>
            <div><p className="font-semibold">{t("feat.4.t")}</p><p className="mt-1 text-sm text-slate-500">{t("feat.4.d")}</p></div>
          </div>
        </aside>
      </div>
    </section>
  );
}
