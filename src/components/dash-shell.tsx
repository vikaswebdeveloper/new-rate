import { LogOut, Bell } from "lucide-react";
import Link from "next/link";
import { Logo, LogoMark } from "@/components/logo";
import { ThemeToggle, LangToggle } from "@/components/toggles";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { logout } from "@/app/(auth)/actions";
import { getT } from "@/i18n";
import { LiveRefresh } from "@/components/live-refresh";

export async function DashShell({
  items, title, subtitle, extra, bell, children,
}: { items: NavItem[]; title: string; subtitle: string; home?: string; extra?: React.ReactNode; bell?: { href: string; count: number }; children: React.ReactNode }) {
  const { t } = await getT();
  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:block dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-16 items-center px-5"><Logo /></div>
        <NavLinks items={items} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur dark:border-slate-800 dark:bg-slate-950/85">
          <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/" aria-label="Home" className="shrink-0 md:hidden"><LogoMark size={34} /></Link>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{title}</p>
                <p className="truncate text-xs text-slate-500">{subtitle}</p>
              </div>
            </div>
            {extra && <div className="hidden min-w-0 flex-1 justify-center lg:flex">{extra}</div>}
            <div className="flex items-center gap-2">
              {bell && (
                <div className="relative">
                  <Link href={bell.href} className="btn-secondary !h-10 !w-10 !p-0 sm:!h-9 sm:!w-9" aria-label={t("alerts.title")} title={t("alerts.title")}><Bell size={18} /></Link>
                  {bell.count > 0 && (
                    <span className="pointer-events-none absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{bell.count > 9 ? "9+" : bell.count}</span>
                  )}
                </div>
              )}
              <div className="flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white/70 p-0.5 dark:border-slate-700 dark:bg-slate-900/70">
                <LangToggle /><ThemeToggle />
              </div>
              <form action={logout}>
                <button className="btn !h-10 border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 sm:!h-9 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20" aria-label={t("nav.logout")}><LogOut size={18} /><span className="hidden lg:inline">{t("nav.logout")}</span></button>
              </form>
            </div>
          </div>
          {extra && <div className="flex justify-center border-t border-slate-100 px-3 py-2 lg:hidden dark:border-slate-800">{extra}</div>}
          <div className="border-t border-slate-100 md:hidden dark:border-slate-800"><NavLinks items={items} horizontal /></div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
        <LiveRefresh />
      </div>
    </div>
  );
}

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
