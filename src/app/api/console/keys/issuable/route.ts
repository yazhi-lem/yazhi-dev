import { getConsolePort } from "@/lib/console";
import { requireAdminMode, requireOperatorKey, toSessionError } from "@/lib/console/session";
import { fail, ok } from "@/lib/console/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET → the domain/role catalog keys may be issued for. No key material. */
export async function GET() {
  try {
    await requireAdminMode();
    const key = await requireOperatorKey();
    const issuable = await (await getConsolePort()).issuableDomains(key);
    return ok({ issuable });
  } catch (err) {
    const error = toSessionError(err);
    console.error("[console] issuable domains failed:", error.code);
    return fail(error);
  }
}
