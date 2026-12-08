import "server-only";
import {
  createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual,
} from "node:crypto";
export const KEY_COOKIE = "yz_console_key";
export const ADMIN_COOKIE = "yz_console_admin";
export const CSRF_COOKIE = "yz_console_csrf";
export const CSRF_HEADER = "x-yazhi-csrf";
/** Sealed cookies: `v2.<iv>.<ciphertext>.<tag>`, AES-256-GCM, all base64url. */
const VERSION = "v2";
/** Legacy signed-only cookies: `v1.<payload>.<signature>`. Read, never written. */
const LEGACY = "v1";

export interface AdminCookie {
  adminToken: string;
  expiresAt: string;
  reason: string;
}

/** Resolved lazily, on first use: `next build` imports this module but never
    calls it, so a production build without the secret must not fail here. */
function secret(): string {
  const configured = process.env.YAZHI_CONSOLE_SECRET?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    // Fail loud rather than sign with a random per-process key: across replicas
    // that silently logs everyone out, with no reason in any log.
    throw new Error(
      "YAZHI_CONSOLE_SECRET is required in production — refusing to seal Console cookies with a random key."
    );
  }
  return randomBytes(32).toString("base64url");
}

const mac = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");
const keyBytes = () => createHash("sha256").update(secret()).digest();

/** Seal a value into a cookie: authenticated encryption, so the browser can
    neither read it (an API key, an admin token) nor forge it. */
export function sign(value: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyBytes(), iv);
  const plaintext = Buffer.from(JSON.stringify(value), "utf8");
  const body = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), body.toString("base64url"), tag.toString("base64url")].join(".");
}

/** Open a sealed cookie; also accepts a legacy `v1.` signed-only cookie so a
    deploy does not sign everyone out. Returns null on any tampering. */
export function unsign<T>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split(".");
  const [version, ...rest] = parts;
  if (version === VERSION) {
    if (rest.length !== 3) return null;
    const [iv, body, tag] = rest;
    try {
      const decipher = createDecipheriv("aes-256-gcm", keyBytes(), Buffer.from(iv, "base64url"));
      decipher.setAuthTag(Buffer.from(tag, "base64url"));
      const plaintext = Buffer.concat([decipher.update(Buffer.from(body, "base64url")), decipher.final()]);
      return JSON.parse(plaintext.toString("utf8")) as T;
    } catch {
      return null;
    }
  }
  if (version === LEGACY) {
    const [payload, signature] = rest;
    if (!payload || !signature) return null;
    const a = Buffer.from(signature);
    const b = Buffer.from(mac(payload));
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    try {
      return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T;
    } catch {
      return null;
    }
  }
  return null;
}

export const newCsrf = () => randomBytes(24).toString("base64url");
export function equal(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export const baseCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
};
