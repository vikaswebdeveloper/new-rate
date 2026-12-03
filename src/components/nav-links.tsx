"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Tags, Users, Send, History, Settings, ShieldCheck, Inbox, ScrollText, Store, Gauge } from "lucide-react";
import clsx from "clsx";

const icons = { dashboard: LayoutDashboard, products: Package, prices: Tags, customers: Users, send: Send, history: History,
  settings: Settings, admins: ShieldCheck, stores: Store, requests: Inbox, audit: ScrollText, usage: Gauge } as const;

export type NavItem = { href: string; label: string; icon: keyof typeof icons };

export function NavLinks({ items, horizontal }: { items: NavItem[]; horizontal?: boolean }) {
  const path = usePathname();
  return (
    <nav className={clsx("flex gap-1", horizontal ? "overflow-x-auto px-3 py-2" : "flex-col p-3")}>
      {items.map((it) => {
        const Icon = icons[it.icon];
        const root = it.href === "/app" || it.href === "/owner";
        const active = root ? path === it.href : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition",
              active
                ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
            )}
          >
            <Icon size={18} />{it.label}
          </Link>
        );
      })}
    </nav>
  );
}
