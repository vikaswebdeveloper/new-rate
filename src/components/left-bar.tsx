"use client";
import { useEffect, useRef } from "react";
import clsx from "clsx";
import type { Remaining } from "@/lib/time";

/** Progress bar of the remaining service time. Width is set via the DOM (CSP-safe) and animates in. */
export function LeftBar({ left }: { left: Remaining | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !left) return;
    const id = requestAnimationFrame(() => { el.style.width = `${left.percent}%`; });
    return () => cancelAnimationFrame(id);
  }, [left]);
  if (!left) return null;
  const bar = left.level === "ok" ? "from-emerald-500 to-accent-500" : left.level === "warn" ? "from-amber-400 to-amber-500" : "from-rose-500 to-rose-600";
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-valuenow={left.percent} aria-valuemin={0} aria-valuemax={100}>
      <div ref={ref} className={clsx("h-full w-0 rounded-full bg-gradient-to-r transition-all duration-1000 ease-out", bar)} />
    </div>
  );
}
