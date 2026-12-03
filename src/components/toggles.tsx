"use client";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun, Languages } from "lucide-react";
import clsx from "clsx";
import { useT } from "@/i18n/provider";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useT();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";

  const toggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = dark ? "light" : "dark";
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setTheme(next);

    // Circular reveal that expands from the button
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = doc.startViewTransition(() => flushSync(() => setTheme(next)));
    await vt.ready;
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  };

  return (
    <button
      type="button" onClick={toggle} className="btn-ghost relative !h-10 !w-10 !p-0 sm:!h-9 sm:!w-9"
      aria-label={dark ? t("common.light") : t("common.dark")} title={dark ? t("common.light") : t("common.dark")}
    >
      <Sun size={18} className={clsx("absolute transition-all duration-500", dark ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-0 opacity-0")} />
      <Moon size={18} className={clsx("absolute transition-all duration-500", dark ? "-rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100")} />
    </button>
  );
}

export function LangToggle() {
  const { lang } = useT();
  const router = useRouter();
  const [spin, setSpin] = useState(false);
  const next = lang === "en" ? "hi" : "en";
  return (
    <button
      type="button"
      className="btn-ghost !h-10 !gap-1.5 !px-2.5 sm:!h-9"
      aria-label={lang === "en" ? "हिन्दी में बदलें" : "Switch to English"}
      onClick={() => {
        setSpin(true);
        setTimeout(() => setSpin(false), 600);
        document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
        router.refresh();
      }}
    >
      <Languages size={18} className={clsx("transition-transform duration-500", spin && "rotate-[360deg] scale-110")} />
      <span className="text-xs font-bold">{lang === "en" ? "हिं" : "EN"}</span>
    </button>
  );
}
