"use client";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

const delays = { 0: "", 1: "delay-100", 2: "delay-200", 3: "delay-300", 4: "delay-500" } as const;

/** Fades/slides children in when they scroll into view. */
export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: keyof typeof delays; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={clsx("reveal", delays[delay], seen && "is-visible", className)}>{children}</div>;
}
