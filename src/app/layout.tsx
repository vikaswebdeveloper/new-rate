import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { APP_NAME } from "@/lib/config";
import { getLang, dictionaries } from "@/i18n";
import { I18nProvider } from "@/i18n/provider";

const inter = Inter({ subsets: ["latin"], variable: "--font-latin" });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva" });

export const metadata: Metadata = {
  title: { default: `${APP_NAME} – Daily price list on WhatsApp`, template: `%s · ${APP_NAME}` },
  description: "Manage products and prices, and send today's rates to your customers on WhatsApp.",
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#020617" }, { color: "#f8fafc" }] };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang={lang} suppressHydrationWarning className={`${inter.variable} ${deva.variable}`}>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem nonce={nonce} disableTransitionOnChange>
          <I18nProvider lang={lang} dict={dictionaries[lang]}>{children}</I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
