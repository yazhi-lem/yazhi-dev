import { getConsolePort } from "@/lib/console";
import { requireOperatorCaller, toSessionError } from "@/lib/console/session";
import { fail, ok } from "@/lib/console/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET → service health (full: sovereignty + resources) and the model roster.
    Operator keys only, not Circle sessions. */
export async function GET() {
  try {
    await requireOperatorCaller();
    const port = await getConsolePort();
    const [health, models] = await Promise.all([port.health(), port.models()]);
    return ok({ monitoring: { health, models } });
  } catch (err) {
    const error = toSessionError(err);
    console.error("[console] monitoring failed:", error.code);
    return fail(error);
  }
}
