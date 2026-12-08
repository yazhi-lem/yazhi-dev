import { consoleConfigured, getConsolePort } from "@/lib/console";
import { ConsoleError } from "@/lib/console/error";
import { toPublicHealth } from "@/lib/console/normalize";
import { fail, ok } from "@/lib/console/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/console/health — public, and only what a stranger may know: status,
    version, uptime, component states. Resource pressure and sovereignty stay
    on `/api/console/monitoring`, behind an operator key. With no target it
    answers 503 `not_configured`, never a host or a stack trace. */
export async function GET() {
  if (!consoleConfigured()) {
    return fail(new ConsoleError(503, "not_configured", "yazhi-api is not configured."));
  }
  try {
    const health = await (await getConsolePort()).health();
    return ok({ health: toPublicHealth(health) });
  } catch (err) {
    const error =
      err instanceof ConsoleError
        ? err
        : new ConsoleError(502, "internal", "The Console health check failed.");
    console.error("[console] health failed:", error.code);
    return fail(error);
  }
}
