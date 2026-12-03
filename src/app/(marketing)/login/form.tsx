"use client";
import Link from "next/link";
import { useActionState } from "react";
import { useT } from "@/i18n/provider";
import { PasswordInput } from "@/components/password-input";
import { login, type AuthState } from "@/app/(auth)/actions";

export function LoginForm() {
  const { t } = useT();
  const [state, action, pending] = useActionState<AuthState, FormData>(login, {});
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="email">{t("common.email")}</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="username" maxLength={120} /></div>
      <div><label className="label" htmlFor="password">{t("login.password")}</label>
        <PasswordInput id="password" name="password" required autoComplete="current-password" maxLength={72} /></div>
      {state.error && (
        <p role="alert" className="text-sm text-rose-600">{state.error === "limited" ? t("login.limited") : t("login.invalid")}</p>
      )}
      <button className="btn-primary w-full" disabled={pending}>{t("login.submit")}</button>
      <div className="space-y-1 text-sm text-slate-500">
        <p>{t("login.forgot")}</p>
        <p>{t("login.noacc")} <Link href="/request-access" className="text-brand-600 hover:underline">{t("nav.request")}</Link></p>
      </div>
    </form>
  );
}
