import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Terms of Service" };

export default function Page() {
  return <LegalPage title="terms.title" sub="terms.sub" items={["terms.1", "terms.2", "terms.3", "terms.4", "terms.5", "terms.6"]} />;
}
