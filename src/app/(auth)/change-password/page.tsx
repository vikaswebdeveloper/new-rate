import type { Metadata } from "next";
import { getT } from "@/i18n";
import { AuthShell } from "@/components/auth-shell";
import { PasswordForm } from "./form";

export const metadata: Metadata = { title: "Set password" };

export default async function Page() {
  const { t } = await getT();
  return (
    <AuthShell title={t("pw.title")} sub={t("pw.sub")}>
      <PasswordForm />
    </AuthShell>
  );
}
