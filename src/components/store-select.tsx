"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Store } from "lucide-react";
import { useT } from "@/i18n/provider";
import { selectStore } from "@/app/app/actions";

/** Store switcher shown in the admin header (only active stores can be selected). */
export function StoreSelect({ stores, currentId }: { stores: { id: string; name: string }[]; currentId: string }) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="relative flex items-center">
      <Store size={16} className="pointer-events-none absolute left-3 text-brand-600 dark:text-brand-300" />
      <select
        aria-label={t("store.switch")} value={currentId} disabled={pending}
        className="input !w-auto max-w-[11rem] !py-1.5 !pl-9 !pr-8 text-sm font-semibold sm:max-w-[15rem]"
        onChange={(e) => start(async () => { const r = await selectStore(e.target.value); if (r.ok) router.refresh(); })}
      >
        {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </label>
  );
}
