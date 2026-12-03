import "server-only";
import { sql } from "@/lib/db";

/**
 * Fixed-window rate limiter backed by the database, so every server instance shares the same counters
 * (an in-memory counter is per instance on serverless hosting and could be sidestepped by hitting another one).
 * One round trip. Returns true when the call is allowed, false when the limit was exceeded.
 *
 * Deliberately NOT fail-open: if the database cannot be reached the caller errors out instead of skipping the check.
 */
export async function rateLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  const secs = Math.max(1, Math.ceil(windowMs / 1000));
  const [r] = await sql.q<{ hits: number }>(
    `insert into rate_limits as r (key, hits, window_start) values ($1, 1, now())
     on conflict (key) do update set
       hits = case when r.window_start <= now() - make_interval(secs => $2::int) then 1 else r.hits + 1 end,
       window_start = case when r.window_start <= now() - make_interval(secs => $2::int) then now() else r.window_start end
     returning hits`,
    [key.slice(0, 200), secs],
  );
  // housekeeping, roughly once in 50 calls: forget windows that ended long ago
  if (Math.random() < 0.02) void sql.q("delete from rate_limits where window_start < now() - interval '1 day'").catch(() => {});
  return r.hits <= max;
}
