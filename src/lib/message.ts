// "Today's price" message format (fixed by product owner):
//
//   📅 Today's Rates – 28 Nov 2026
//   Rice – ₹52/kg
//   Sugar – ₹44/kg
//   - Shop Name powered by नया RATE
import { APP_NAME } from "@/lib/config";

export type PriceLine = { name: string; unit: string; price: number };

export function formatPrice(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export function todayLabel(d = new Date()) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
    .format(d).replace(/ Sept /, " Sep ");
}

export function buildMessage(lines: PriceLine[], shopName: string, d = new Date()) {
  return [
    `📅 Today's Rates – ${todayLabel(d)}`,
    ...lines.map((l) => `${l.name} – ₹${formatPrice(l.price)}/${l.unit}`),
    `- ${shopName} powered by ${APP_NAME}`,
  ].join("\n");
}

export const waLink = (phone: string, body: string) => `https://wa.me/${phone}?text=${encodeURIComponent(body)}`;
