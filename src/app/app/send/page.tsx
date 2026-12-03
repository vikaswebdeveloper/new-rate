import type { Metadata } from "next";
import { requireStore } from "@/lib/store";
import { tenantTx } from "@/lib/db";
import { getT } from "@/i18n";
import { PageTitle } from "@/components/dash-shell";
import { encryptionReady } from "@/lib/secret";
import { SendBox, type ApiInfo } from "./client";

export const metadata: Metadata = { title: "Send box" };

export default async function Page() {
  const { s, store } = await requireStore();
  const { t } = await getT();
  const [data] = await tenantTx(s.tenant.id, store.id, (db) =>
    db.q<{ customers: { id: string; name: string; phone: string; tags: string[] }[] | null; products: { id: string; name: string; unit: string; price: number }[] | null; api: ApiInfo | null }>(
      `select (select json_agg(c order by c.name) from (select id, name, phone, tags from customers order by name limit 2000) c) as customers,
              (select json_agg(p order by p.name) from (select id, name, unit, price from products where price is not null) p) as products,
              (select json_build_object('name', display_name, 'phone', display_phone, 'phoneNumberId', phone_number_id, 'template', template_name, 'lang', template_lang)
                 from store_api_settings limit 1) as api`));
  const customers = data.customers ?? [];
  const products = data.products ?? [];
  return (
    <>
      <PageTitle title={t("send.title")} sub={t("send.noprices")} />
      <SendBox
        shop={store.name}
        api={data.api}
        keyReady={encryptionReady()}
        customers={customers}
        products={products.map((p) => ({ id: p.id, name: p.name, unit: p.unit, price: Number(p.price) }))}
      />
    </>
  );
}
