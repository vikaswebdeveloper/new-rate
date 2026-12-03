import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** AES-256-GCM for secrets stored in the database (e.g. a store's WhatsApp API token). Format: v1.iv.tag.ciphertext (base64url). */
function key() {
  const b = Buffer.from(process.env.APP_ENCRYPTION_KEY ?? "", "base64");
  if (b.length !== 32) throw new Error("APP_ENCRYPTION_KEY must be 32 random bytes, base64-encoded");
  return b;
}

export const encryptionReady = () => Buffer.from(process.env.APP_ENCRYPTION_KEY ?? "", "base64").length === 32;

export function encryptSecret(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), ct.toString("base64url")].join(".");
}

export function decryptSecret(stored: string) {
  const [v, iv, tag, ct] = stored.split(".");
  if (v !== "v1" || !iv || !tag || !ct) throw new Error("bad secret format");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64url")), d.final()]).toString("utf8");
}
