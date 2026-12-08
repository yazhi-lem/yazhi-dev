import "server-only";
/** Signed-in caller and elevation. `DescribeCaller` is absent on `main`, so
    capabilities are coarse: operator → `platform.admin`, Circle → `tenant.member`. */
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import {
  CircleCallError, circleConfigured, enterAdminMode, exitAdminMode, getAdminMode,
  signIn, verifyOperatorKey, type AdminModeStatus,
} from "@/lib/circle/client";
import { clearSession, currentAccount, sameOrigin, writeSession } from "@/lib/circle/session";
import type { CircleAccount } from "@/lib/circle/types";
import { ConsoleError, toConsoleError } from "./error";
import {
  ADMIN_COOKIE, CSRF_COOKIE, CSRF_HEADER, KEY_COOKIE, baseCookie, equal, newCsrf,
  sign, unsign, type AdminCookie,
} from "./cookies";
export type ConsoleCaller =
  | { kind: "operator"; capabilities: ["platform.admin"]; account: null; adminMode: AdminModeStatus }
  | { kind: "tenant"; capabilities: ["tenant.member"]; account: CircleAccount; adminMode: null };
export const INACTIVE: AdminModeStatus = Object.freeze({ active: false, expiresAt: "", reason: "" });
const notConfigured = () =>
  new ConsoleError(503, "not_configured", "yazhi-api is not configured for this Console.");
const operatorKey = async () =>
  unsign<{ apiKey: string }>((await cookies()).get(KEY_COOKIE)?.value)?.apiKey ?? null;
async function adminStatus(key: string, admin: AdminCookie | null): Promise<AdminModeStatus> {
  if (!admin) return INACTIVE;
  const at = Date.parse(admin.expiresAt);
  if (Number.isFinite(at) && at <= Date.now()) return INACTIVE;
  try {
    const status = await getAdminMode(key);
    return status.active ? status : INACTIVE;
  } catch {
    return INACTIVE;
  }
}
export async function getCaller(): Promise<ConsoleCaller | null> {
  const key = await operatorKey();
  if (key) {
    const admin = unsign<AdminCookie>((await cookies()).get(ADMIN_COOKIE)?.value);
    return {
      kind: "operator", capabilities: ["platform.admin"], account: null,
      adminMode: await adminStatus(key, admin),
    };
  }
  const account = await currentAccount();
  return account
    ? { kind: "tenant", capabilities: ["tenant.member"], account, adminMode: null }
    : null;
}
export async function requireCaller(): Promise<ConsoleCaller> {
  const caller = await getCaller();
  if (!caller) throw new ConsoleError(401, "unauthenticated", "Sign in to the Console first.");
  return caller;
}
export async function requireOperatorCaller(): Promise<Extract<ConsoleCaller, { kind: "operator" }>> {
  const caller = await requireCaller();
  if (caller.kind !== "operator") {
    throw new ConsoleError(403, "forbidden", "This page is for operator keys.");
  }
  return caller;
}
export async function requireOperatorKey(): Promise<string> {
  const key = await operatorKey();
  if (!key) throw new ConsoleError(401, "unauthenticated", "Sign in with an operator key first.");
  return key;
}
export async function requireAdminMode(): Promise<{ adminToken: string; expiresAt: string }> {
  const caller = await requireCaller();
  if (caller.kind !== "operator") {
    throw new ConsoleError(403, "forbidden", "Admin mode is for operator keys.");
  }
  if (!caller.adminMode.active) {
    throw new ConsoleError(403, "not_elevated", "This action needs admin mode.", "Enter admin mode first.");
  }
  const admin = unsign<AdminCookie>((await cookies()).get(ADMIN_COOKIE)?.value);
  if (!admin) throw new ConsoleError(403, "not_elevated", "This action needs admin mode.");
  return { adminToken: admin.adminToken, expiresAt: admin.expiresAt };
}
export async function ensureCsrf(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(CSRF_COOKIE)?.value;
  if (existing) return existing;
  const token = newCsrf();
  jar.set(CSRF_COOKIE, token, { ...baseCookie, httpOnly: false });
  return token;
}
export function requireSameOrigin(req: NextRequest): void {
  if (!sameOrigin(req)) throw new ConsoleError(403, "cross_site", "Cross-site request refused.");
}
export function requireCsrf(req: NextRequest): void {
  const cookie = req.cookies.get(CSRF_COOKIE)?.value ?? "";
  const header = req.headers.get(CSRF_HEADER) ?? "";
  if (!cookie || !header || !equal(cookie, header)) {
    throw new ConsoleError(403, "cross_site", "Cross-site request refused.");
  }
}
export async function signInOperator(apiKey: string): Promise<void> {
  if (!circleConfigured()) throw notConfigured();
  await verifyOperatorKey(apiKey);
  (await cookies()).set(KEY_COOKIE, sign({ apiKey }), { ...baseCookie, maxAge: 604800 });
}
export async function signInTenant(email: string, password: string): Promise<CircleAccount> {
  if (!circleConfigured()) throw notConfigured();
  const tokens = await signIn(email, password);
  await writeSession(tokens);
  return tokens.account;
}
export async function elevate(reason: string): Promise<AdminModeStatus> {
  const key = await operatorKey();
  if (!key) throw new ConsoleError(401, "unauthenticated", "Sign in with an operator key first.");
  const session = await enterAdminMode(key, reason);
  const ttl = Math.floor((Date.parse(session.expiresAt) - Date.now()) / 1000);
  (await cookies()).set(
    ADMIN_COOKIE,
    sign({ adminToken: session.adminToken, expiresAt: session.expiresAt, reason: session.reason }),
    { ...baseCookie, maxAge: ttl > 0 ? ttl : 900 }
  );
  return { active: true, expiresAt: session.expiresAt, reason: session.reason };
}
export async function dropElevation(): Promise<void> {
  const jar = await cookies();
  const key = await operatorKey();
  const admin = unsign<AdminCookie>(jar.get(ADMIN_COOKIE)?.value);
  if (key && admin?.adminToken) {
    try {
      await exitAdminMode(key, admin.adminToken);
    } catch {
      // best effort: an expired session must not block signing out
    }
  }
  jar.delete(ADMIN_COOKIE);
}
export async function signOut(): Promise<void> {
  const jar = await cookies();
  await dropElevation();
  jar.delete(KEY_COOKIE);
  jar.delete(CSRF_COOKIE);
  await clearSession();
}
export function toSessionError(err: unknown): ConsoleError {
  if (err instanceof ConsoleError) return err;
  if (err instanceof CircleCallError) {
    const code =
      err.status === 401 ? "unauthenticated"
      : err.status === 403 ? "forbidden"
      : err.status === 400 ? "invalid_argument"
      : err.status === 409 ? "conflict"
      : err.status === 429 ? "rate_limited"
      : err.status === 503 ? "upstream_unavailable"
      : "internal";
    return new ConsoleError(err.status, code, err.message);
  }
  return toConsoleError(err);
}
