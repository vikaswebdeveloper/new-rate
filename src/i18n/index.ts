import "server-only";
import { cookies } from "next/headers";
import { en, type Key } from "./en";
import { hi } from "./hi";
import { LANGS, type Lang } from "@/lib/config";

export const dictionaries = { en, hi } as const;

export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get("lang")?.value;
  return (LANGS as readonly string[]).includes(v ?? "") ? (v as Lang) : "en";
}

export async function getT() {
  const lang = await getLang();
  const dict = dictionaries[lang] as Record<Key, string>;
  return { lang, t: (k: Key) => dict[k] };
}
