import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin, actionAdmin } from "@/lib/auth";
import { remaining, type Remaining } from "@/lib/time";

export const STORE_COOKIE = process.env.NODE_ENV === "production" ? "__Host-store" : "store";

export type StoreState = "pending" | "active" | "expired" | "suspended" | "rejected";
export type Store = {
  id: string; name: string; city: string | null; state: StoreState;
  periodDays: number | null; startsAt: Date | null; expiresAt: Date | null; left: Remaining | null;
};

export type StoreRow = {
  id: string; name: string; city: string | null; status: "pending" | "active" | "suspended" | "rejected";
  period_days: number | null; starts_at: Date | null; expires_at: Date | null;
};

export const toStore = (r: StoreRow): Store => {
  const left = r.status === "active" ? remaining(r.expires_at, r.period_days) : null;
  const state: StoreState = r.status === "active" ? (left && !left.expired ? "active" : "expired") : r.status;
  return { id: r.id, name: r.name, city: r.city, state, periodDays: r.period_days, startsAt: r.starts_at, expiresAt: r.expires_at, left };
};

/** The stores + currently selected store of the logged-in admin (cached per request). */
export const getStoreContext = cache(async () => {
  const s = await requireAdmin();
  const stores = s.stores.map(toStore); // already loaded together with the session
  const wanted = (await cookies()).get(STORE_COOKIE)?.value;
  const usable = stores.filter((x) => x.state === "active");
  // The cookie is only a preference: it is re-validated against the tenant's own stores every time.
  const current = usable.find((x) => x.id === wanted) ?? usable[0] ?? null;
  return { session: s, stores, current };
});

/** For admin pages that work on store data. Sends the admin to the Stores page if no store is usable. */
export async function requireStore() {
  const { session, stores, current } = await getStoreContext();
  if (!current) redirect("/app/stores");
  return { s: session, store: current, stores };
}

/** For server actions on store data: re-checks everything, never trusts the client. */
export async function actionStore() {
  const s = await actionAdmin();
  const stores = s.stores.map(toStore);
  const wanted = (await cookies()).get(STORE_COOKIE)?.value;
  const usable = stores.filter((x) => x.state === "active");
  const current = usable.find((x) => x.id === wanted) ?? usable[0];
  if (!current) throw new Error("No active store");
  return { s, store: current };
}
