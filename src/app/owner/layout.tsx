import { requireOwner } from "@/lib/auth";
import { getT } from "@/i18n";
import { DashShell } from "@/components/dash-shell";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const s = await requireOwner();
  const { t } = await getT();
  return (
    <DashShell
      title="Owner"
      subtitle={s.email}
      items={[
        { href: "/owner", label: t("owner.dashboard"), icon: "dashboard" },
        { href: "/owner/admins", label: t("owner.admins"), icon: "admins" },
        { href: "/owner/stores", label: t("owner.stores"), icon: "stores" },
        { href: "/owner/requests", label: t("owner.requests"), icon: "requests" },
        { href: "/owner/usage", label: t("owner.usage"), icon: "usage" },
        { href: "/owner/audit", label: t("owner.audit"), icon: "audit" },
      ]}
    >
      {children}
    </DashShell>
  );
}
