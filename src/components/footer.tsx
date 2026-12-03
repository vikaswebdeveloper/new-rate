import Link from "next/link";
import { ArrowUp, Mail, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { getT } from "@/i18n";
import { APP_NAME, CONTACT_EMAIL } from "@/lib/config";

export async function Footer() {
  const { t } = await getT();
  const cols = [
    { h: t("footer.product"), l: [["/features", t("nav.features")], ["/how-it-works", t("nav.how")], ["/pricing", t("nav.pricing")], ["/faq", t("nav.faq")]] },
    { h: t("footer.company"), l: [["/contact", t("nav.contact")], ["/security", t("security.title")], ["/login", t("nav.login")]] },
    { h: t("footer.legal"), l: [["/privacy", t("privacy.title")], ["/terms", t("terms.title")], ["/cookies", t("cookies.title")]] },
  ] as const;
  return (
    <footer className="relative mt-24 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-500/60 to-transparent" />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.6fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-slate-600 dark:text-slate-400">{t("footer.tagline")}</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-brand-600 hover:underline dark:text-brand-300">
            <Mail size={16} />{CONTACT_EMAIL}
          </a>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <ShieldCheck size={14} />{t("feat.4.t")}
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.h}>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{c.h}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {c.l.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-slate-600 transition hover:translate-x-0.5 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} {APP_NAME}. {t("footer.rights")}</p>
          <p>{t("footer.made")} 🇮🇳</p>
          <Link href="#top" className="inline-flex items-center gap-1 hover:text-brand-600"><ArrowUp size={14} />{t("footer.top")}</Link>
        </div>
      </div>
    </footer>
  );
}
