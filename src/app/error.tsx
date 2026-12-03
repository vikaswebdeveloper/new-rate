"use client";
import Link from "next/link";
import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { useT } from "@/i18n/provider";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useT();
  useEffect(() => { console.error(error.digest ?? "client error"); }, [error]);
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="grid-bg pointer-events-none absolute inset-0 -z-10" />
      <span className="flex h-16 w-16 animate-pop-in items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"><TriangleAlert size={30} /></span>
      <h1 className="mt-6 text-3xl font-extrabold">{t("err.title")}</h1>
      <p className="mt-2 max-w-md text-slate-500">{t("err.d")}</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-slate-400">ref: {error.digest}</p>}
      <div className="mt-8 flex gap-3">
        <button className="btn-primary" onClick={reset}>{t("err.retry")}</button>
        <Link href="/" className="btn-secondary">{t("err.home")}</Link>
      </div>
    </main>
  );
}
