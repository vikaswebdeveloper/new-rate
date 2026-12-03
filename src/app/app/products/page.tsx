import type { Metadata } from "next";
import { requireStore } from "@/lib/store";
import { tenantTx } from "@/lib/db";
import { getT } from "@/i18n";
import { searchText, likePattern } from "@/lib/validators";
import { PageTitle } from "@/components/dash-shell";
import { ListSearch } from "@/components/list-search";
import { AddProduct, ProductRow } from "./client";

export const metadata: Metadata = { title: "Products" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { s, store } = await requireStore();
  const { t } = await getT();
  const q = searchText((await searchParams).q);
  const products = await tenantTx(s.tenant.id, store.id, (db) =>
    db.q<{ id: string; name: string; unit: string; price: string | null }>(
      "select id, name, unit, price from products where ($1 = '' or name ilike $2) order by name limit 500", [q, likePattern(q)]));
  return (
    <>
      <PageTitle title={t("app.products")} action={<ListSearch className="w-full sm:w-72" />} />
      <AddProduct />
      <div className="card mt-6 overflow-hidden !p-0">
        <div className="hidden gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_5.75rem] dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
          <span>{t("common.name")}</span><span>{t("prod.unit")}</span><span>{t("prod.price")}</span><span className="text-right">{t("common.actions")}</span>
        </div>
        {products.length ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">{products.map((x) => <ProductRow key={x.id} p={{ id: x.id, name: x.name, unit: x.unit, price: x.price === null ? "" : String(Number(x.price)) }} />)}</div>
        ) : (
          <p className="py-10 text-center text-sm text-slate-500">{q ? t("common.noresults") : t("prod.empty")}</p>
        )}
      </div>
    </>
  );
}
