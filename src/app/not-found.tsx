import Link from "next/link";
import { Compass } from "lucide-react";
import { getT } from "@/i18n";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Backdrop } from "@/components/sections";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <div className="flex min-h-screen flex-col">
      <Backdrop />
      <Navbar />
      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 pt-24 text-center">
        <Compass size={44} className="animate-float text-brand-500" />
        <p className="gradient-text mt-4 text-8xl font-extrabold sm:text-9xl">404</p>
        <h1 className="mt-2 text-2xl font-bold">{t("notfound.title")}</h1>
        <p className="mt-2 max-w-md text-slate-500">{t("notfound.d")}</p>
        <Link href="/" className="btn-primary mt-8 !px-6 !py-3">{t("notfound.home")}</Link>
      </main>
      <Footer />
    </div>
  );
}
