import { after } from "next/server";
import Link from "next/link";
import { Bell } from "lucide-react";
import { getStoreContext } from "@/lib/store";
import { raiseAlert, expiryBucket } from "@/lib/alerts";
import { getT } from "@/i18n";
import { DashShell } from "@/components/dash-shell";
import { StoreSelect } from "@/components/store-select";
import { LeftBadge } from "@/components/store-ui";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { session: s, stores, current } = await getStoreContext();
  const { t } = await getT();
  const usable = stores.filter((x) => x.state === "active");

  // Service-period reminders (7 / 3 / 1 days left, and "expired"), raised once per store and period.
  const have = new Set(s.alertKeys);
  const due: { kind: "expiry" | "expired"; key: string; storeId: string; detail: string }[] = [];
  for (const st of stores) {
    if (!st.expiresAt || (st.state !== "active" && st.state !== "expired")) continue;
    const period = st.expiresAt.toISOString().slice(0, 10);
    const msLeft = st.expiresAt.getTime() - Date.now();
    if (st.state === "expired") {
      if (msLeft < -30 * 86_400_000) continue; // long gone: not worth an alert
      const key = `expired:${st.id}:${period}`;
      if (!have.has(key)) due.push({ kind: "expired", key, storeId: st.id, detail: `${st.name}|0` });
    } else {
      const b = expiryBucket(msLeft);
      if (!b) continue;
      const key = `expiry:${st.id}:${b}:${period}`;
      if (!have.has(key)) due.push({ kind: "expiry", key, storeId: st.id, detail: `${st.name}|${b}` });
    }
  }
  if (due.length) after(async () => { for (const d of due) await raiseAlert({ kind: d.kind, tenantId: s.tenant.id, storeId: d.storeId, detail: d.detail, dedupeKey: d.key }).catch(() => {}); });
  const items = [
    { href: "/app", label: t("app.dashboard"), icon: "dashboard" },
    { href: "/app/products", label: t("app.products"), icon: "products" },
    { href: "/app/prices", label: t("app.prices"), icon: "prices" },
    { href: "/app/customers", label: t("app.customers"), icon: "customers" },
    { href: "/app/send", label: t("app.send"), icon: "send" },
    { href: "/app/history", label: t("app.history"), icon: "history" },
    { href: "/app/stores", label: t("store.title"), icon: "stores" },
    { href: "/app/settings", label: t("app.settings"), icon: "settings" },
  ] as const;
  return (
    <DashShell
      title={s.tenant.name}
      subtitle={s.fullName}
      items={[...items]}
      bell={{ href: "/app/alerts", count: s.unreadAlerts }}
      extra={
        current && (
          <div className="flex min-w-0 items-center gap-2">
            {usable.length > 1 ? <StoreSelect stores={usable.map((x) => ({ id: x.id, name: x.name }))} currentId={current.id} /> : <span className="truncate text-sm font-semibold">{current.name}</span>}
            <LeftBadge left={current.left} />
          </div>
        )
      }
    >
      {s.unreadAlerts > 0 && (
        <Link href="/app/alerts" className="mb-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-900 transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <Bell size={16} />{s.unreadAlerts} {t("alerts.unread")}
        </Link>
      )}
      {children}
    </DashShell>
  );
}
