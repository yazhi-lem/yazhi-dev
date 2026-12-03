import { NextResponse } from "next/server";
import { consoleConfigured, getConsolePort } from "@/lib/console";
import { ConsoleError, errorBody } from "@/lib/console/error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/console/health — public and secret-free. With no target it answers
    503 `not_configured`, never a host or stack trace. */
export async function GET() {
  if (!consoleConfigured()) {
    const error = new ConsoleError(503, "not_configured", "yazhi-api is not configured.");
    return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
  }
  try {
    const health = await (await getConsolePort()).health();
    return NextResponse.json({ ok: true, health });
  } catch (err) {
    const error =
      err instanceof ConsoleError
        ? err
        : new ConsoleError(502, "internal", "The Console health check failed.");
    console.error("[console] health failed:", error.code);
    return NextResponse.json({ ok: false, error: errorBody(error) }, { status: error.status });
  }
}
