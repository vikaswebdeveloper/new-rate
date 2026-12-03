import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone, CalendarDays, Package, Users, MessageSquare, Store as StoreIcon, MapPin, ArrowRight } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { sql } from "@/lib/db";
import { toStore, type StoreRow, type StoreState } from "@/lib/store";
import { getT } from "@/i18n";
import type { Key } from "@/i18n/en";
import { fmtDate } from "@/lib/time";
import { searchText, likePattern } from "@/lib/validators";
import { PageTitle } from "@/components/dash-shell";
import { ListSearch } from "@/components/list-search";
import { Disclosure } from "@/components/disclosure";
import { LeftBadge } from "@/components/store-ui";
import { CreateAdminForm, AdminActions } from "../client";

export const metadata: Metadata = { title: "Admins" };

type RawStore = Omit<StoreRow, "starts_at" | "expires_at"> & { starts_at: string | null; expires_at: string | null };
type Row = {
  id: string; name: string; status: "active" | "suspended"; admin_name: string | null; email: string | null; phone: string | null; joined: Date;
  products: string; customers: string; messages: string; stores: RawStore[];
};
const badge: Record<StoreState, string> = { pending: "badge-amber", active: "badge-green", expired: "badge-red", suspended: "badge-red", rejected: "badge-slate" };

const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireOwner();
  const { t } = await getT();
  const q = searchText((await searchParams).q);
  // One round trip. The owner sees only COUNTS of an admin's data, never the products/prices/customers themselves.
  const tenants = await sql.q<Row>(
    `select t.id, t.name, t.status, u.full_name as admin_name, u.email, u.phone, t.created_at as joined,
            (select count(*) from products  x where x.tenant_id = t.id) as products,
            (select count(*) from customers x where x.tenant_id = t.id) as customers,
            (select count(*) from messages  x where x.tenant_id = t.id) as messages,
            coalesce((select json_agg(json_build_object('id', s.id, 'name', s.name, 'city', s.city, 'status', s.status,
                        'period_days', s.period_days, 'starts_at', s.starts_at, 'expires_at', s.expires_at) order by s.created_at)
                        from stores s where s.tenant_id = t.id), '[]'::json) as stores
       from tenants t left join users u on u.tenant_id = t.id and u.role = 'admin'
      where ($1 = '' or t.name ilike $2 or u.email ilike $2 or u.full_name ilike $2)
      order by t.created_at desc limit 200`,
    [q, likePattern(q)],
  );

  return (
    <>
      <PageTitle title={t("owner.admins")} action={<ListSearch className="w-full sm:w-72" />} />
      <CreateAdminForm />

      <div className="mt-8 space-y-3">
        {tenants.length === 0 && <p className="card py-10 text-center text-slate-500">{q ? t("common.noresults") : t("owner.empty")}</p>}
        {tenants.map((x) => {
          const stores = x.stores.map((s) => toStore({ ...s, starts_at: s.starts_at ? new Date(s.starts_at) : null, expires_at: s.expires_at ? new Date(s.expires_at) : null }));
          const pending = stores.filter((s) => s.state === "pending").length;
          return (
            <Disclosure
              key={x.id}
              header={
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-sm font-bold text-white">{initials(x.name)}</span>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="truncate font-semibold">{x.name}</p>
                    <p className="truncate text-xs text-slate-500">{x.admin_name} · {x.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={x.status === "active" ? "badge-green" : "badge-red"}>{x.status === "active" ? t("common.active") : t("common.suspended")}</span>
                    <span className="badge-slate gap-1"><StoreIcon size={12} />{stores.length}</span>
                    {pending > 0 && <span className="badge-amber">{pending} {t("common.pending")}</span>}
                  </div>
                </div>
              }
            >
              <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
                {/* contact + usage */}
                <div className="space-y-5">
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex items-center gap-2.5"><Mail size={15} className="shrink-0 text-slate-400" /><dd className="truncate">{x.email}</dd></div>
                    <div className="flex items-center gap-2.5"><Phone size={15} className="shrink-0 text-slate-400" /><dd>{x.phone ?? "–"}</dd></div>
                    <div className="flex items-center gap-2.5"><CalendarDays size={15} className="shrink-0 text-slate-400" /><dd>{fmtDate(x.joined)}</dd></div>
                  </dl>
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("owner.counts")}</p>
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { i: Package, v: x.products, l: t("app.products") },
                        { i: Users, v: x.customers, l: t("app.customers") },
                        { i: MessageSquare, v: x.messages, l: t("app.history") },
                      ].map(({ i: Icon, v, l }) => (
                        <div key={l} className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
                          <Icon size={16} className="mx-auto text-brand-600 dark:text-brand-300" />
                          <p className="mt-1 text-xl font-extrabold leading-none">{v}</p>
                          <p className="mt-1 truncate text-[11px] text-slate-500">{l}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* stores */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("owner.stores")}</p>
                    <Link href={`/owner/stores?q=${encodeURIComponent(x.email ?? x.name)}`} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">
                      {t("chart.manage")} <ArrowRight size={12} className="inline" />
                    </Link>
                  </div>
                  <ul className="space-y-2">
                    {stores.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{s.name}</p>
                          <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                            {s.city && <><MapPin size={11} />{s.city} · </>}{s.expiresAt ? `${t("owner.expires")}: ${fmtDate(s.expiresAt)}` : "–"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={badge[s.state]}>{t(`store.status.${s.state}` as Key)}</span>
                          {s.state === "active" && <LeftBadge left={s.left} />}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800"><AdminActions id={x.id} status={x.status} /></div>
            </Disclosure>
          );
        })}
      </div>
    </>
  );
}
