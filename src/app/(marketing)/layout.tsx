import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Backdrop } from "@/components/sections";
import { getSession } from "@/lib/auth";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  // Logged-in visitors (e.g. after clicking the logo) get a Dashboard button instead of Log in.
  const s = await getSession();
  const dashHref = s ? (s.role === "owner" ? "/owner" : "/app") : null;
  return (
    <div id="top" className="flex min-h-screen flex-col">
      <Backdrop />
      <Navbar dashHref={dashHref} />
      <main className="flex-1 pt-20">{children}</main>
      <Footer />
    </div>
  );
}
