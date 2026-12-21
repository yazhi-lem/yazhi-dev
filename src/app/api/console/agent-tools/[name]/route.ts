import type { NextRequest } from "next/server";
import { callAgentToolRoute } from "@/lib/agent-tools/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/console/agent-tools/<agent>__<tool> — run one read-only agent
    tool, e.g. kural__kb_lookup with { "arguments": { "query": "…" } }. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  return callAgentToolRoute(req, name);
}
