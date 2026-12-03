import type { Metadata } from "next";
import { getT } from "@/i18n";
import { PageHead, Faq, CtaBand } from "@/components/sections";
import { PricingBoard } from "@/components/price-calc";

export const metadata: Metadata = { title: "Pricing" };

export default async function Page() {
  const { t } = await getT();
  return (
    <>
      <section className="relative overflow-hidden px-4 pb-4 pt-14">
        <PageHead title={t("price.title")} sub={t("price.sub")} />
      </section>
      <section className="mx-auto max-w-6xl px-4">
        <div className="animate-fade-up [animation-delay:150ms]"><PricingBoard /></div>
        <h2 className="mt-24 text-center text-2xl font-extrabold sm:text-3xl">{t("faq.title")}</h2>
        <Faq only={["pricing"]} />
        <CtaBand />
      </section>
    </>
  );
}
