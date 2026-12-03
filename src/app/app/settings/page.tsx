import type { Metadata } from "next";
import Link from "next/link";
import { getStoreContext } from "@/lib/store";
import { getT } from "@/i18n";
import { PageTitle } from "@/components/dash-shell";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  const { session: s, current } = await getStoreContext();
  const { t } = await getT();
  return (
    <>
      <PageTitle title={t("app.settings")} />
      <div className="card max-w-xl space-y-5">
        <div><p className="label">{t("store.current")}</p><p className="font-semibold">{current?.name ?? "–"}</p></div>
        <div><p className="label">{t("common.name")}</p><p className="font-semibold">{s.fullName}</p></div>
        <div><p className="label">{t("common.email")}</p><p className="font-semibold">{s.email}</p></div>
        <Link href="/change-password" className="btn-secondary">{t("settings.changepw")}</Link>
      </div>
    </>
  );
}
