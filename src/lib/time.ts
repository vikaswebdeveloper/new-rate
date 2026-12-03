// Service-period helpers (pure functions: safe on server and client).
const DAY = 86_400_000;
const HOUR = 3_600_000;

export type Remaining = { expired: boolean; days: number; hours: number; level: "ok" | "warn" | "danger" | "expired"; percent: number };

/** Time left until `expires`. `periodDays` (if known) gives a progress percentage of time remaining. */
export function remaining(expires: Date | null, periodDays?: number | null, now = Date.now()): Remaining | null {
  if (!expires) return null;
  const ms = expires.getTime() - now;
  if (ms <= 0) return { expired: true, days: 0, hours: 0, level: "expired", percent: 0 };
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  const total = (periodDays ?? 30) * DAY;
  return {
    expired: false, days, hours,
    level: days >= 6 ? "ok" : days >= 3 ? "warn" : "danger",
    percent: Math.max(2, Math.min(100, Math.round((ms / total) * 100))),
  };
}

type T = (k: "time.day" | "time.days" | "time.hour" | "time.hours" | "time.left" | "time.expired") => string;

/**
 * "30 days left", "2 days 5 hours left", "5 hours left", "Expired".
 * From 3 days up the count is rounded UP (29 d 23 h shows as "30 days"), the way people count days.
 */
export function formatLeft(t: T, r: Remaining | null) {
  if (!r) return "";
  if (r.expired) return t("time.expired");
  const unit = (n: number, one: "time.day" | "time.hour", many: "time.days" | "time.hours") => `${n} ${n === 1 ? t(one) : t(many)}`;
  if (r.days >= 3) {
    const d = r.days + (r.hours > 0 ? 1 : 0);
    return `${unit(d, "time.day", "time.days")} ${t("time.left")}`;
  }
  const parts = [r.days ? unit(r.days, "time.day", "time.days") : "", r.hours || !r.days ? unit(r.hours, "time.hour", "time.hours") : ""].filter(Boolean);
  return `${parts.join(" ")} ${t("time.left")}`;
}

export const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }) : "–";
