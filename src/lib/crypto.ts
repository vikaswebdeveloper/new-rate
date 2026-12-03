import "server-only";
import { randomBytes, scrypt, timingSafeEqual, createHash, randomInt, type ScryptOptions } from "node:crypto";

const N = 2 ** 15, R = 8, P = 1, KEYLEN = 64;
const opts: ScryptOptions = { N, r: R, p: P, maxmem: 128 * 1024 * 1024 };

const derive = (pw: string, salt: Buffer, o: ScryptOptions = opts) =>
  new Promise<Buffer>((res, rej) => scrypt(pw, salt, KEYLEN, o, (e, k) => (e ? rej(e) : res(k))));

/** scrypt$N$r$p$salt$hash */
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await derive(pw, salt);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(pw: string, stored: string) {
  const [alg, n, r, p, s, h] = stored.split("$");
  if (alg !== "scrypt" || !h) return false;
  const expected = Buffer.from(h, "base64");
  const key = await derive(pw, Buffer.from(s, "base64"), { N: +n, r: +r, p: +p, maxmem: 128 * 1024 * 1024 });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

// Pre-computed hash so unknown-email logins cost the same time as real ones (no user enumeration by timing).
let dummy: Promise<string> | undefined;
export const dummyHash = () => (dummy ??= hashPassword("not-a-real-password"));

export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
/** Cryptographically random temporary password (shown once to the owner). */
export function generateTempPassword(len = 14) {
  let s = "";
  for (let i = 0; i < len; i++) s += chars[randomInt(chars.length)];
  return s + "#7";
}
