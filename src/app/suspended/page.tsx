import { getT } from "@/i18n";
import { AuthShell } from "@/components/auth-shell";
import { logout } from "../(auth)/actions";

export default async function Page() {
  const { t } = await getT();
  return (
    <AuthShell title={t("suspended.title")} sub={t("suspended.d")}>
      <form action={logout}><button className="btn-secondary w-full">{t("nav.logout")}</button></form>
    </AuthShell>
  );
}
