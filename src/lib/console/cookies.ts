import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
export const KEY_COOKIE = "yz_console_key";
export const ADMIN_COOKIE = "yz_console_admin";
export const CSRF_COOKIE = "yz_console_csrf";
export const CSRF_HEADER = "x-yazhi-csrf";
const VERSION = "v1";
const SECRET =
  process.env.YAZHI_CONSOLE_SECRET?.trim() || randomBytes(32).toString("base64url");
export interface AdminCookie {
  adminToken: string;
  expiresAt: string;
  reason: string;
}
const mac = (value: string) => createHmac("sha256", SECRET).update(value).digest("base64url");
export function sign(value: unknown): string {
  const payload = Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
  return `${VERSION}.${payload}.${mac(payload)}`;
}
export function unsign<T>(token: string | undefined): T | null {
  if (!token) return null;
  const [version, payload, signature] = token.split(".");
  if (version !== VERSION || !payload || !signature) return null;
  const a = Buffer.from(signature);
  const b = Buffer.from(mac(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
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
