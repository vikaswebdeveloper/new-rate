import { z } from "zod";
import { DEFAULT_COUNTRY_CODE } from "@/lib/config";

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, "").trim();
const text = (min: number, max: number) => z.string().transform(clean).pipe(z.string().min(min).max(max));

export const email = z.string().transform((s) => s.trim().toLowerCase()).pipe(z.email().max(120));
export const password = z.string().min(10).max(72)
  .refine((p) => /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p), "weak");

/** Accepts "98765 43210", "+91 98765 43210", "919876543210" -> "919876543210" */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/[^\d]/g, "");
  if (d.length === 10) d = DEFAULT_COUNTRY_CODE + d;
  return /^[1-9]\d{7,14}$/.test(d) ? d : null;
}
export const phone = z.string().transform((s, ctx) => {
  const n = normalizePhone(s);
  if (!n) { ctx.addIssue({ code: "custom", message: "phone" }); return z.NEVER; }
  return n;
});

export const uuid = z.uuid();
export const loginSchema = z.object({ email, password: z.string().min(1).max(72) });
export const accessRequestSchema = z
  .object({
    type: z.enum(["account", "question"]).default("account"),
    business: text(2, 80), name: text(2, 80), email,
    phone: z.string().max(20).optional().default(""),
    stores: z.coerce.number().int().min(1).max(500).optional().default(1),
    message: z.string().transform(clean).pipe(z.string().max(450)),
  })
  .refine((v) => v.type === "account" || v.message.length >= 5, { path: ["message"] });
export const createAdminSchema = z.object({
  business: text(2, 80), name: text(2, 80), email, phone: z.string().max(20).optional().default(""),
});
export const productSchema = z.object({
  name: text(1, 80), unit: text(1, 20),
  price: z.union([z.literal(""), z.coerce.number().min(0).max(99999999)]).optional(),
});
export const customerSchema = z.object({ name: text(1, 80), phone });

/** "Wholesale, retail" -> ["Wholesale", "retail"]: at most 10 tags of 1-24 characters, no duplicates (ignoring case). */
export function parseTags(v: unknown): string[] {
  if (typeof v !== "string") return [];
  const out: string[] = [];
  for (const raw of v.split(/[,;|]/)) {
    const t = clean(raw).replace(/\s+/g, " ").slice(0, 24);
    if (t && !out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t);
    if (out.length >= 10) break;
  }
  return out;
}

export const storeSchema = z.object({ name: text(2, 80), city: z.string().transform(clean).pipe(z.string().max(60)).optional().default("") });
export const daysSchema = z.coerce.number().int().min(1).max(3650);
/** Search text from the URL: trimmed, short, safe for ILIKE. */
export const searchText = (v: unknown) => (typeof v === "string" ? clean(v).slice(0, 60) : "");
export const likePattern = (q: string) => "%" + q.replace(/[\\%_]/g, (m) => "\\" + m) + "%"; // escapes \ % _ for ILIKE
