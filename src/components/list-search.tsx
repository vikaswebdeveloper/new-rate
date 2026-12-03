"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useT } from "@/i18n/provider";

/** Search box that keeps the query in the URL (?q=) so the server filters the list. */
export function ListSearch({ className = "" }: { className?: string }) {
  const { t } = useT();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [v, setV] = useState(params.get("q") ?? "");
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const id = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      if (v.trim()) next.set("q", v.trim().slice(0, 60)); else next.delete("q");
      router.replace(next.size ? `${path}?${next}` : path, { scroll: false });
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);

  return (
    <div className={`relative ${className}`}>
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="search" value={v} onChange={(e) => setV(e.target.value)} maxLength={60}
        placeholder={t("common.search.ph")} aria-label={t("common.search")} className="input !pl-10 !pr-9"
      />
      {v && (
        <button type="button" aria-label="Clear" onClick={() => setV("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
          <X size={14} />
        </button>
      )}
    </div>
  );
}
