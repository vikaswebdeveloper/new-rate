import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Page() {
  return <LegalPage title="privacy.title" sub="privacy.sub" items={["privacy.1", "privacy.2", "privacy.3", "privacy.4", "privacy.5", "privacy.6"]} />;
}
