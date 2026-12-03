import { NextRequest, NextResponse } from "next/server";
import { consoleConfigured } from "@/lib/console";
import { ConsoleError, errorBody } from "@/lib/console/error";
import {
  ensureCsrf, getCaller, requireCsrf, requireSameOrigin, signInOperator, signInTenant,
  signOut, toSessionError,
} from "@/lib/console/session";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const failure = (err: unknown): NextResponse => {
  const error = toSessionError(err);
  console.error("[console] session failed:", error.code);
  return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
};
/** GET → who is signed in, the CSRF token and admin-mode status. */
export async function GET() {
  try {
    const [caller, csrfToken] = await Promise.all([getCaller(), ensureCsrf()]);
    return NextResponse.json({ ok: true, signedIn: Boolean(caller), caller, csrfToken, configured: consoleConfigured() });
  } catch (err) {
    return failure(err);
  }
}
/** POST → sign in with a platform key or a Circle email + password. */
export async function POST(req: NextRequest) {
  try {
    requireSameOrigin(req);
    const body = await req.json().catch(() => null);
    if (body?.kind === "key") {
      const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
      if (!apiKey) throw new ConsoleError(400, "invalid_argument", "Paste an API key.");
      await signInOperator(apiKey);
    } else if (body?.kind === "password") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const password = typeof body.password === "string" ? body.password : "";
      if (!email || !password) {
        throw new ConsoleError(400, "invalid_argument", "Email and password are required.");
      }
      await signInTenant(email, password);
    } else {
      throw new ConsoleError(400, "invalid_argument", "Choose a sign-in kind.");
    }
    const caller = await getCaller();
    return NextResponse.json({ ok: true, signedIn: Boolean(caller), caller });
  } catch (err) {
    return failure(err);
  }
}
/** DELETE → sign out and clear every console and Circle cookie. */
export async function DELETE(req: NextRequest) {
  try {
    requireSameOrigin(req);
    requireCsrf(req);
    await signOut();
    return NextResponse.json({ ok: true, signedIn: false });
  } catch (err) {
    return failure(err);
  }
}
