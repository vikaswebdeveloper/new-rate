"use client";
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import clsx from "clsx";

/**
 * A card whose whole header is a button: click (or Enter/Space) to open and close the details.
 * Content is rendered on the server and animates open with a CSS grid-rows transition.
 */
export function Disclosure({ header, children, defaultOpen = false, className }: {
  header: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean; className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className={clsx("card overflow-hidden !p-0 transition-shadow", open && "shadow-float", className)}>
      <button
        type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-slate-800/40"
      >
        <div className="min-w-0 flex-1">{header}</div>
        <ChevronDown size={20} className={clsx("shrink-0 text-slate-400 transition-transform duration-300", open && "rotate-180 text-brand-600")} />
      </button>
      <div id={id} role="region" className={clsx("grid transition-all duration-300 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-slate-100 px-4 py-5 sm:px-5 dark:border-slate-800">{children}</div>
        </div>
      </div>
    </div>
  );
}
