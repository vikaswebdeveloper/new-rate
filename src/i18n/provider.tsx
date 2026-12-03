"use client";
import { createContext, useContext } from "react";
import type { Key } from "./en";
import type { Lang } from "@/lib/config";

type Ctx = { lang: Lang; dict: Record<Key, string> };
const I18nCtx = createContext<Ctx | null>(null);

export function I18nProvider({ lang, dict, children }: Ctx & { children: React.ReactNode }) {
  return <I18nCtx.Provider value={{ lang, dict }}>{children}</I18nCtx.Provider>;
}

export function useT() {
  const c = useContext(I18nCtx);
  if (!c) throw new Error("I18nProvider missing");
  return { lang: c.lang, t: (k: Key) => c.dict[k] };
}
