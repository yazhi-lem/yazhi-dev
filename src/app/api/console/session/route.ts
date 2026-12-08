import { NextRequest } from "next/server";
import { consoleConfigured } from "@/lib/console";
import { ConsoleError } from "@/lib/console/error";
import { loginLimiter } from "@/lib/console/login-limit";
import { fail, ok } from "@/lib/console/respond";
import {
  ensureCsrf, getCaller, requireCsrf, requireSameOrigin, signInOperator, signInTenant,
  signOut, toSessionError,
} from "@/lib/console/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failure = (err: unknown) => {
  const error = toSessionError(err);
  console.error("[console] session failed:", error.code);
  return fail(error);
};

/** Best-effort client address for the password limiter. Behind a proxy this is
    the first hop's address; behind two, every caller shares one — the limiter
    then counts them together, which still blocks a single loud script. */
function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

/** GET → who is signed in, the CSRF token and admin-mode status. */
export async function GET() {
  try {
    const [caller, csrfToken] = await Promise.all([getCaller(), ensureCsrf()]);
    return ok({ signedIn: Boolean(caller), caller, csrfToken, configured: consoleConfigured() });
  } catch (err) {
    return failure(err);
  }
}

/** POST → sign in with a platform key or a Circle email + password.
    Password attempts are counted per (ip, email); five failures in a minute
    answers 429 instead of calling Circle again. */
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
      const limitKey = `${clientIp(req)}|${email}`;
      const wait = loginLimiter.blockedFor(limitKey);
      if (wait > 0) {
        throw new ConsoleError(
          429,
          "rate_limited",
          "Too many sign-in attempts.",
          `Wait ${wait} seconds and try again.`,
        );
      }
      try {
        await signInTenant(email, password);
        loginLimiter.clear(limitKey);
      } catch (err) {
        loginLimiter.fail(limitKey);
        throw err;
      }
    } else {
      throw new ConsoleError(400, "invalid_argument", "Choose a sign-in kind.");
    }
    const caller = await getCaller();
    return ok({ signedIn: Boolean(caller), caller });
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
    return ok({ signedIn: false });
  } catch (err) {
    return failure(err);
  }
}
