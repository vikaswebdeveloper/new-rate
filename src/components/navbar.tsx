"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import clsx from "clsx";
import { Logo } from "@/components/logo";
import { ThemeToggle, LangToggle } from "@/components/toggles";
import { useT } from "@/i18n/provider";

/** Floating, 3-column navbar: logo | links | actions */
export function Navbar({ dashHref = null }: { dashHref?: string | null }) {
  const { t } = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const links = [
    ["/features", t("nav.features")], ["/how-it-works", t("nav.how")], ["/pricing", t("nav.pricing")],
    ["/faq", t("nav.faq")], ["/contact", t("nav.contact")],
  ] as const;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-50 px-3 animate-nav-in">
      <div
        className={clsx(
          "pointer-events-auto mx-auto max-w-6xl rounded-2xl border backdrop-blur-md transition-all duration-300",
          scrolled
            ? "border-slate-200/80 bg-white/85 shadow-float dark:border-slate-700/70 dark:bg-slate-900/85"
            : "border-slate-200/50 bg-white/60 shadow-soft dark:border-slate-800/60 dark:bg-slate-900/55",
        )}
      >
        <div className="grid h-14 grid-cols-2 items-center px-3 md:grid-cols-[1fr_auto_1fr]">
          {/* column 1: logo */}
          <div className="justify-self-start"><Logo /></div>

          {/* column 2: links */}
          <nav className="hidden items-center gap-1 justify-self-center md:flex" aria-label="Main">
            {links.map(([href, label]) => {
              const active = path === href;
              return (
                <Link
                  key={href} href={href} aria-current={active ? "page" : undefined}
                  className={clsx(
                    "relative rounded-xl px-3 py-1.5 text-sm font-medium transition-colors",
                    active ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
                  )}
                >{label}</Link>
              );
            })}
          </nav>

          {/* column 3: actions */}
          <div className="flex items-center gap-1 justify-self-end">
            <LangToggle />
            <ThemeToggle />
            <Link href={dashHref ?? "/login"} className="btn-primary hidden !py-2 sm:inline-flex">{dashHref ? t("nav.dashboard") : t("nav.login")}</Link>
            <button
              type="button" className="btn-ghost !h-10 !w-10 !p-0 md:hidden" aria-expanded={open} aria-label={t("nav.menu")}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* mobile menu */}
        <div className={clsx("grid overflow-hidden transition-all duration-300 md:hidden", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
          <div className="min-h-0">
            <nav className="flex flex-col gap-1 border-t border-slate-200/70 p-3 dark:border-slate-700/60" aria-label="Mobile">
              {links.map(([href, label]) => (
                <Link key={href} href={href} className={clsx("rounded-xl px-3 py-2.5 text-sm font-medium", path === href ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200" : "text-slate-700 dark:text-slate-200")}>{label}</Link>
              ))}
              <Link href={dashHref ?? "/login"} className="btn-primary mt-1">{dashHref ? t("nav.dashboard") : t("nav.login")}</Link>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
