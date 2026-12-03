import type { Metadata } from "next";
import { requireStore } from "@/lib/store";
import { tenantTx } from "@/lib/db";
import { getT } from "@/i18n";
import { PageTitle } from "@/components/dash-shell";
import { PriceTable } from "./client";
import { formatPrice } from "@/lib/message";

export const metadata: Metadata = { title: "Today's prices" };

const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

export default async function Page() {
  const { s, store } = await requireStore();
  const { t } = await getT();
  // products + price history in ONE round trip
  const [data] = await tenantTx(s.tenant.id, store.id, (db) =>
    db.q<{
      products: { id: string; name: string; unit: string; price: string | null; price_updated_at: string | null }[] | null;
      history: { id: string; price: string; changed_at: string; name: string; unit: string }[] | null;
    }>(
      `select (select json_agg(p order by p.name) from (select id, name, unit, price, price_updated_at from products) p) as products,
              (select json_agg(h order by h.changed_at desc) from (
                 select ph.id, ph.price, ph.changed_at, p.name, p.unit
                   from price_history ph join products p on p.id = ph.product_id
                  order by ph.changed_at desc limit 30) h) as history`));
  const products = (data.products ?? []).map((p) => ({ ...p, price_updated_at: p.price_updated_at ? new Date(p.price_updated_at) : null }));
  const history = (data.history ?? []).map((h) => ({ ...h, changed_at: new Date(h.changed_at) }));
  const today = day(new Date());
  const rows = products.map((p) => ({
    id: p.id, name: p.name, unit: p.unit, price: p.price === null ? "" : String(Number(p.price)),
    state: p.price === null ? "never" : p.price_updated_at && day(p.price_updated_at) === today ? "updated" : "stale",
  })) as { id: string; name: string; unit: string; price: string; state: "never" | "updated" | "stale" }[];

  return (
    <>
      <PageTitle title={t("app.prices")} sub={t("prices.sub")} />
      {rows.length ? <PriceTable rows={rows} /> : <p className="card text-center text-slate-500">{t("prod.empty")}</p>}

      <h2 className="mb-3 mt-10 text-lg font-semibold">{t("prices.history")}</h2>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>{t("common.name")}</th><th>{t("prod.price")}</th><th>{t("common.created")}</th></tr></thead>
          <tbody>
            {history.length ? history.map((h) => (
              <tr key={h.id}>
                <td>{h.name}</td>
                <td className="font-semibold">₹{formatPrice(Number(h.price))}/{h.unit}</td>
                <td className="text-slate-500">{h.changed_at.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
              </tr>
            )) : <tr><td className="py-8 text-center text-slate-500">{t("common.none")}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
