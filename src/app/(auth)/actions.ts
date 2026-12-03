"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { createSession, destroySession, getSession, currentSessionId } from "@/lib/auth";
import { hashPassword, verifyPassword, dummyHash } from "@/lib/crypto";
import { loginSchema, password as passwordSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/ratelimit";
import { raiseAlert, recordLogin, requestInfo } from "@/lib/alerts";

export type AuthState = { error?: "invalid" | "limited" | "weak" | "mismatch" | "failed" };

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

type U = { id: string; password_hash: string; role: "owner" | "admin"; tenant_id: string | null; failed_attempts: number; locked: boolean };

export async function login(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: "invalid" };
  const { email, password } = parsed.data;

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!(await rateLimit(`login:ip:${ip}`, 30, 10 * 60 * 1000))) return { error: "limited" };
  // also per account: stops one attacker from burning the CPU (scrypt) on a single email from many addresses
  if (!(await rateLimit(`login:email:${email}`, 20, 10 * 60 * 1000))) return { error: "limited" };

  const [u] = await sql.q<U>(
    "select id, password_hash, role, tenant_id, failed_attempts, (locked_until is not null and locked_until > now()) as locked from users where email = $1",
    [email],
  );

  // Always run one scrypt verification (equal timing, no user enumeration).
  const ok = await verifyPassword(password, u?.password_hash ?? (await dummyHash()));
  if (!u) return { error: "invalid" };
  if (u.locked) return { error: "limited" };

  if (!ok) {
    const fails = u.failed_attempts + 1;
    if (fails >= MAX_FAILS) {
      await sql.q("update users set failed_attempts = 0, locked_until = now() + ($2 || ' minutes')::interval where id = $1", [u.id, String(LOCK_MINUTES)]);
      await raiseAlert({ kind: "lockout", tenantId: u.tenant_id, userId: u.id, detail: `${MAX_FAILS} wrong passwords from IP ${ip}. Sign-in paused for ${LOCK_MINUTES} minutes.` });
    } else await sql.q("update users set failed_attempts = $2 where id = $1", [u.id, fails]);
    return { error: "invalid" };
  }

  await sql.q("update users set failed_attempts = 0, locked_until = null where id = $1", [u.id]);
  await createSession(u.id);
  await recordLogin(u.id, u.tenant_id);
  redirect(u.role === "owner" ? "/owner" : "/app");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function changePassword(_: AuthState, fd: FormData): Promise<AuthState> {
  const s = await getSession();
  if (!s) redirect("/login");

  if (!(await rateLimit(`pw:${s.userId}`, 8, 10 * 60 * 1000))) return { error: "failed" };
  const pw = String(fd.get("password") ?? "");
  if (pw !== String(fd.get("confirm") ?? "")) return { error: "mismatch" };
  if (!passwordSchema.safeParse(pw).success) return { error: "weak" };

  const hash = await hashPassword(pw);
  await sql.q("update users set password_hash = $2, must_change_password = false where id = $1", [s.userId, hash]);
  // sign out every other device
  await sql.q("delete from sessions where user_id = $1 and id <> $2", [s.userId, await currentSessionId()]);
  await raiseAlert({ kind: "password_changed", tenantId: s.tenant?.id ?? null, userId: s.userId, detail: (await requestInfo()).device.label });
  redirect(s.role === "owner" ? "/owner" : "/app");
}
