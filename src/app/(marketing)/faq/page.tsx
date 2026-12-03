import type { Metadata } from "next";
import { getT } from "@/i18n";
import { content } from "@/i18n/content";
import { PageHead, Faq, FaqNav, StillQuestions } from "@/components/sections";

export const metadata: Metadata = { title: "FAQ" };

export default async function Page() {
  const { lang } = await getT();
  const f = content[lang].faq;
  return (
    <>
      <section className="relative overflow-hidden px-4 pb-6 pt-14">
        <PageHead title={f.title} sub={f.sub} />
        <FaqNav />
      </section>
      <div className="px-4"><Faq /><StillQuestions /></div>
    </>
  );
}
