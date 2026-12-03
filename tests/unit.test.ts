import { describe, it, expect, beforeAll } from "vitest";
import { priceFor, BASE_PRICE, TIERS } from "@/lib/pricing";
import { buildMessage, formatPrice, waLink } from "@/lib/message";
import { remaining } from "@/lib/time";
import { normalizePhone, parseTags, likePattern, password } from "@/lib/validators";
import { parseCustomerCsv } from "@/lib/csv";
import { deviceOf, expiryBucket } from "@/lib/alerts";
import { encryptSecret, decryptSecret, encryptionReady } from "@/lib/secret";

describe("pricing", () => {
  it("charges 500 for one store and gives volume discounts to every store", () => {
    expect(BASE_PRICE).toBe(500);
    expect(priceFor(1)).toMatchObject({ per: 500, total: 500, saved: 0 });
    expect(priceFor(2)).toMatchObject({ per: 450, total: 900, saved: 100 });
    expect(priceFor(5)).toMatchObject({ per: 425, total: 2125 });
    expect(priceFor(10)).toMatchObject({ per: 400, total: 4000, saved: 1000 });
    expect(priceFor(0).total).toBe(500); // never below one store
  });
  it("tiers are contiguous", () => {
    for (let i = 1; i < TIERS.length; i++) expect(TIERS[i].min).toBe(TIERS[i - 1].max + 1);
  });
});

describe("message format", () => {
  const day = new Date("2026-11-28T06:00:00Z");
  it("builds the fixed Today's Rates message with the store name and the site name", () => {
    const m = buildMessage([{ name: "Rice", unit: "kg", price: 52 }, { name: "Sugar", unit: "kg", price: 44.5 }], "Jain Store", day);
    expect(m.split("\n")).toEqual([
      "📅 Today's Rates – 28 Nov 2026",
      "Rice – ₹52/kg",
      "Sugar – ₹44.5/kg",
      "- Jain Store powered by नया RATE",
    ]);
  });
  it("formats prices without trailing zeros", () => {
    expect(formatPrice(52)).toBe("52");
    expect(formatPrice(52.5)).toBe("52.5");
    expect(formatPrice(52.25)).toBe("52.25");
  });
  it("encodes the wa.me link safely", () => {
    const l = waLink("919876543210", "a b&c=d\nÉ");
    expect(l.startsWith("https://wa.me/919876543210?text=")).toBe(true);
    expect(l).not.toMatch(/[ &]c=|\n/);
  });
});

describe("service period", () => {
  const now = new Date("2026-11-28T00:00:00Z").getTime();
  it("counts days and hours left, and flags expiry", () => {
    expect(remaining(new Date(now + 10 * 86400e3), 30, now)).toMatchObject({ expired: false, days: 10, level: "ok" });
    expect(remaining(new Date(now + 2 * 86400e3 + 3 * 3600e3), 30, now)).toMatchObject({ days: 2, hours: 3 });
    expect(remaining(new Date(now - 1000), 30, now)).toMatchObject({ expired: true, level: "expired" });
    expect(remaining(null, 30, now)).toBeNull();
  });
});

describe("validators", () => {
  it("normalises phone numbers", () => {
    expect(normalizePhone("98765 43210")).toBe("919876543210");
    expect(normalizePhone("+91 98765-43210")).toBe("919876543210");
    expect(normalizePhone("919876543210")).toBe("919876543210");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("abc")).toBeNull();
  });
  it("enforces strong passwords", () => {
    expect(password.safeParse("short1A").success).toBe(false);
    expect(password.safeParse("alllowercase123").success).toBe(false);
    expect(password.safeParse("GoodPassw0rd!").success).toBe(true);
  });
  it("escapes LIKE wildcards in search text", () => {
    expect(likePattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
  });
  it("parses customer tags (max 10, 24 chars, no duplicates ignoring case)", () => {
    expect(parseTags("Wholesale, retail; WHOLESALE | vip")).toEqual(["Wholesale", "retail", "vip"]);
    expect(parseTags("a".repeat(40))[0]).toHaveLength(24);
    expect(parseTags(Array.from({ length: 20 }, (_, i) => `t${i}`).join(","))).toHaveLength(10);
    expect(parseTags(undefined)).toEqual([]);
    expect(parseTags(" , ,")).toEqual([]);
  });
});

describe("customer CSV", () => {
  it("reads name,phone and name,phone,tags, ignores the header, keeps commas in names", () => {
    const { rows, skipped } = parseCustomerCsv([
      "name,phone,tags",
      "Ram Traders,98765 43210,Wholesale;VIP",
      '"Shah, Mehta & Co",9876543211',
      "Sita,9876543212,",
      "bad line without phone",
      "Nobody,123",
    ].join("\n"));
    expect(rows.get("919876543210")).toEqual({ name: "Ram Traders", tags: ["Wholesale", "VIP"] });
    expect(rows.get("919876543211")).toEqual({ name: "Shah, Mehta & Co", tags: [] });
    expect(rows.get("919876543212")).toEqual({ name: "Sita", tags: [] });
    expect(rows.size).toBe(3);
    expect(skipped).toBe(2);
  });
  it("strips control characters from names", () => {
    expect(parseCustomerCsv("Ra\u0007m,9876543210").rows.get("919876543210")?.name).toBe("Ram");
  });
});

describe("alerts helpers", () => {
  it("recognises the device from the user agent", () => {
    expect(deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64) Chrome/120 Safari/537 Edg/120").label).toBe("Edge on Windows");
    expect(deviceOf("Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537").label).toBe("Chrome on Android");
    expect(deviceOf("").label).toBe("Browser on Unknown OS");
  });
  it("picks the reminder bucket", () => {
    const d = 86_400_000;
    expect(expiryBucket(10 * d)).toBeNull();
    expect(expiryBucket(6 * d)).toBe(7);
    expect(expiryBucket(2.5 * d)).toBe(3);
    expect(expiryBucket(0.5 * d)).toBe(1);
  });
});

describe("secret encryption (WhatsApp tokens)", () => {
  beforeAll(() => { process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64"); });
  it("round-trips and never stores the plain text", () => {
    expect(encryptionReady()).toBe(true);
    const enc = encryptSecret("EAAG-secret-token");
    expect(enc.startsWith("v1.")).toBe(true);
    expect(enc).not.toContain("secret");
    expect(decryptSecret(enc)).toBe("EAAG-secret-token");
    expect(encryptSecret("EAAG-secret-token")).not.toBe(enc); // fresh random IV every time
  });
  it("detects tampering and a wrong key", () => {
    const enc = encryptSecret("abc");
    const bad = enc.slice(0, -2) + (enc.endsWith("A") ? "B" : "A") + enc.slice(-1);
    expect(() => decryptSecret(bad)).toThrow();
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString("base64");
    expect(() => decryptSecret(enc)).toThrow();
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
  });
  it("refuses a missing or short key", () => {
    process.env.APP_ENCRYPTION_KEY = "short";
    expect(encryptionReady()).toBe(false);
    expect(() => encryptSecret("x")).toThrow();
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
  });
});
