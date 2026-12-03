import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

const g = globalThis as unknown as { __pool?: Pool };
function makePool() {
  const p = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 8,
    // Keep warm connections around: a fresh TLS connection to Neon costs ~700 ms, a round trip ~100 ms.
    idleTimeoutMillis: 5 * 60_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
  });
  p.on("error", () => { /* an idle connection was dropped by the server; the pool replaces it */ });
  return p;
}
const pool = g.__pool ?? (g.__pool = makePool());

export type Db = { q<T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]): Promise<T[]> };

const wrap = (c: Pick<PoolClient, "query">): Db => ({
  async q<T extends QueryResultRow>(text: string, params: unknown[] = []) {
    return (await c.query<T>(text, params)).rows;
  },
});

/**
 * PRIVILEGED queries (table owner, bypasses RLS).
 * Use ONLY for: login/session lookup, owner panel (after an owner check), public contact form.
 * Never for tenant data - use tenantTx().
 */
export const sql = wrap(pool);

export async function tx<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const r = await fn(wrap(c));
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Tenant + store scoped transaction. Drops to the low-privilege role `app_rls` and sets
 * `app.tenant_id` / `app.store_id` (transaction-local), so PostgreSQL Row-Level Security filters
 * every statement to that tenant AND that store - and only while the store is approved and
 * inside its service period. Both ids must come from the validated session / store lookup.
 * Pass storeId = null for tenant-level queries (listing / requesting stores).
 *
 * Performance: begin + role + both settings go out as ONE round trip (the ids are strictly
 * validated UUIDs, so inlining them is injection-safe), then the queries, then commit.
 */
export async function tenantTx<T>(tenantId: string, storeId: string | null, fn: (db: Db) => Promise<T>): Promise<T> {
  if (!UUID.test(tenantId) || (storeId !== null && !UUID.test(storeId))) throw new Error("Invalid scope");
  const c = await pool.connect();
  try {
    await c.query(
      `begin; set local role app_rls; select set_config('app.tenant_id', '${tenantId}', true), set_config('app.store_id', '${storeId ?? ""}', true)`,
    );
    const r = await fn(wrap(c));
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
