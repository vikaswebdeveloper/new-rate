// Helpers for dashboard charts.
import type { Bar } from "@/components/charts";

/** The last 14 calendar days (India time) as a SQL row source named d. */
export const LAST14 = `generate_series((now() at time zone 'Asia/Kolkata')::date - 13, (now() at time zone 'Asia/Kolkata')::date, interval '1 day') as d`;

const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** rows from a `to_char(d,'YYYY-MM-DD') as day, n` query -> bars */
export function toBars(rows: { day: string; n: string | number }[]): Bar[] {
  return rows.map((r) => {
    const dt = new Date(`${r.day}T00:00:00Z`);
    return { label: short.format(dt), tip: long.format(dt), value: Number(r.n) };
  });
}
