import type { Metadata } from "next";
import { getT } from "@/i18n";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Log in" };

export default async function Page() {
  const { t } = await getT();
  return (
    <section className="flex min-h-[calc(100vh-5rem)] supports-[height:100dvh]:min-h-[calc(100dvh-5rem)] items-center justify-center px-4 py-12">
      <div className="card w-full max-w-md animate-pop-in !p-8">
        <h1 className="text-2xl font-extrabold">{t("login.title")}</h1>
        <p className="mt-1 text-sm text-slate-500">{t("login.sub")}</p>
        <div className="mt-6"><LoginForm /></div>
      </div>
    </section>
  );
}
