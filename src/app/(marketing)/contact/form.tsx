"use client";
import { useActionState, useState } from "react";
import { CheckCircle2, Send, UserPlus, MessageCircleQuestion } from "lucide-react";
import clsx from "clsx";
import { useT } from "@/i18n/provider";
import { submitContact, type FormState } from "./actions";

export function ContactForm() {
  const { t } = useT();
  const [type, setType] = useState<"account" | "question">("account");
  const [state, action, pending] = useActionState<FormState, FormData>(submitContact, {});
  const account = type === "account";

  if (state.ok)
    return (
      <div className="card flex animate-pop-in items-start gap-3 text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="mt-0.5 shrink-0" /> <p>{t("contact.ok")}</p>
      </div>
    );

  const tabs = [
    { v: "account" as const, label: t("contact.type.account"), icon: UserPlus },
    { v: "question" as const, label: t("contact.type.question"), icon: MessageCircleQuestion },
  ];

  return (
    <form action={action} className="card !p-0 overflow-hidden">
      <div className="bg-gradient-to-br from-brand-600 via-brand-600 to-accent-600 p-6 text-white">
        <h2 key={type} className="animate-pop-in text-xl font-extrabold !text-white">{account ? t("contact.form.account") : t("contact.form.question")}</h2>
        <p key={`d${type}`} className="mt-1 animate-pop-in text-sm text-white/85">{account ? t("contact.form.account.d") : t("contact.form.question.d")}</p>
        <div role="radiogroup" className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-black/20 p-1">
          {tabs.map(({ v, label, icon: Icon }) => (
            <label
              key={v}
              className={clsx(
                "flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition",
                type === v ? "bg-white text-brand-700 shadow" : "text-white/85 hover:bg-white/10",
              )}
            >
              <input type="radio" name="type" value={v} checked={type === v} onChange={() => setType(v)} className="sr-only" />
              <Icon size={16} />{label}
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-4 p-6">
        {/* honeypot */}
        <div className="hidden" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="business">{t("contact.business")}</label>
            <input id="business" name="business" className="input" required minLength={2} maxLength={80} /></div>
          <div><label className="label" htmlFor="name">{t("contact.name")}</label>
            <input id="name" name="name" className="input" required minLength={2} maxLength={80} autoComplete="name" /></div>
          <div><label className="label" htmlFor="email">{t("common.email")}</label>
            <input id="email" name="email" type="email" className="input" required maxLength={120} autoComplete="email" /></div>
          <div><label className="label" htmlFor="phone">{t("common.phone")}</label>
            <input id="phone" name="phone" type="tel" className="input" maxLength={20} autoComplete="tel" /></div>
        </div>
        {account && (
          <div className="animate-pop-in"><label className="label" htmlFor="stores">{t("contact.stores")}</label>
            <input id="stores" name="stores" type="number" min={1} max={500} defaultValue={1} className="input sm:w-40" /></div>
        )}
        <div><label className="label" htmlFor="message">{account ? t("contact.message.opt") : t("contact.message")}</label>
          <textarea id="message" name="message" rows={4} required={!account} minLength={account ? undefined : 5} maxLength={450} className="input" />
          <p className="mt-1.5 text-xs text-slate-500">{t("contact.fast")}</p></div>
        {state.error && (
          <p role="alert" className="text-sm text-rose-600">{state.error === "limited" ? t("contact.limited") : t("common.error")}</p>
        )}
        <button className="btn-primary w-full !py-3" disabled={pending}><Send size={16} />{t("contact.submit")}</button>
      </div>
    </form>
  );
}
