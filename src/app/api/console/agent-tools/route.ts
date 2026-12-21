import { listAgentToolsRoute } from "@/lib/agent-tools/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/console/agent-tools — yazhi-api's read-only agent tools this
    site may call, over the Yazhi Bridge's MCP route. Maintainers only. */
export async function GET() {
  return listAgentToolsRoute();
}
