import clsx from "clsx";
import { Clock } from "lucide-react";
import { getT } from "@/i18n";
import { formatLeft, type Remaining } from "@/lib/time";

const tone = {
  ok: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  warn: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  danger: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  expired: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
} as const;

/** "23 days left" pill, coloured by urgency. */
export async function LeftBadge({ left }: { left: Remaining | null }) {
  if (!left) return null;
  const { t } = await getT();
  return (
    <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", tone[left.level])}>
      <Clock size={13} />{formatLeft(t, left)}
    </span>
  );
}
