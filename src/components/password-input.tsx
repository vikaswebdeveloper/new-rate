"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useT } from "@/i18n/provider";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">;

/** Password field with a show / hide button. */
export function PasswordInput(props: Props) {
  const { t } = useT();
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className={`input !pr-11 ${props.className ?? ""}`} />
      <button
        type="button" onClick={() => setShow((s) => !s)}
        aria-label={show ? t("common.hide") : t("common.show")} title={show ? t("common.hide") : t("common.show")}
        aria-pressed={show}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-500 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
