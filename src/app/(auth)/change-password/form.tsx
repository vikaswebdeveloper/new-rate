"use client";
import { useActionState } from "react";
import { useT } from "@/i18n/provider";
import { PasswordInput } from "@/components/password-input";
import { changePassword, type AuthState } from "../actions";

export function PasswordForm() {
  const { t } = useT();
  const [state, action, pending] = useActionState<AuthState, FormData>(changePassword, {});
  const msg = state.error === "weak" ? t("pw.weak") : state.error === "mismatch" ? t("pw.mismatch") : state.error ? t("common.error") : "";
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="password">{t("pw.new")}</label>
        <PasswordInput id="password" name="password" required minLength={10} maxLength={72} autoComplete="new-password" /></div>
      <div><label className="label" htmlFor="confirm">{t("pw.confirm")}</label>
        <PasswordInput id="confirm" name="confirm" required minLength={10} maxLength={72} autoComplete="new-password" /></div>
      {msg && <p role="alert" className="text-sm text-rose-600">{msg}</p>}
      <button className="btn-primary w-full" disabled={pending}>{t("pw.submit")}</button>
    </form>
  );
}
