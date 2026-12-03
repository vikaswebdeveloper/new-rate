"use server";
import { headers } from "next/headers";
import { sql } from "@/lib/db";
import { accessRequestSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/ratelimit";

export type FormState = { ok?: boolean; error?: "invalid" | "limited" | "failed" };

export async function submitContact(_: FormState, fd: FormData): Promise<FormState> {
  // Honeypot: bots fill hidden fields. Pretend success.
  if (String(fd.get("website") ?? "") !== "") return { ok: true };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!(await rateLimit(`contact:${ip}`, 5, 60 * 60 * 1000))) return { error: "limited" };

  const parsed = accessRequestSchema.safeParse({
    type: fd.get("type") || "account", business: fd.get("business"), name: fd.get("name"), email: fd.get("email"),
    phone: fd.get("phone") ?? "", stores: fd.get("stores") || 1, message: fd.get("message") ?? "",
  });
  if (!parsed.success) return { error: "invalid" };
  const v = parsed.data;
  const head = v.type === "account" ? `[ACCOUNT REQUEST] Stores: ${v.stores}` : "[QUESTION]";
  const note = `${head}\n${v.message}`.trim().slice(0, 500);

  try {
    // Persistent (database) limits: 30 messages/hour overall, 3/day per email.
    const [c] = await sql.q<{ total: string; mine: string }>(
      `select count(*) filter (where created_at > now() - interval '1 hour') as total,
              count(*) filter (where email = $1 and created_at > now() - interval '1 day') as mine
         from access_requests`,
      [v.email],
    );
    if (Number(c.total) >= 30 || Number(c.mine) >= 3) return { error: "limited" };
    await sql.q(
      "insert into access_requests (business_name, full_name, email, phone, note) values ($1, $2, $3, $4, $5)",
      [v.business, v.name, v.email, v.phone || null, note],
    );
    return { ok: true };
  } catch {
    return { error: "failed" };
  }
}
