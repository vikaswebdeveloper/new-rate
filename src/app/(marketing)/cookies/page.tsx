import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Cookie Policy" };

export default function Page() {
  return <LegalPage title="cookies.title" sub="cookies.sub" items={["cookies.1", "cookies.2", "cookies.3"]} />;
}
