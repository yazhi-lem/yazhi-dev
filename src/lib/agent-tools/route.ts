import "server-only";

/** The two /api/console/agent-tools routes, kept out of the route files so
    those stay a few lines of glue.

    Who may call: a signed-in Circle account in YAZHI_MAINTAINERS, fail-closed.
    The tools run on this site's yazhi-api key, so they read that tenant's
    data (Kural's knowledge base first). Opening them wider is a decision for
    a later change, not a default. A call must also be same-origin. */

import { NextResponse, type NextRequest } from "next/server";
import { currentAccount, sameOrigin } from "@/lib/circle/session";
import { CircleCallError } from "@/lib/circle/client";
import { isMaintainer } from "@/lib/api/maintainers";
import { AgentToolError, agentToolsClient, agentToolsConfigured, parseCallBody } from "./index";

/** Bodies are read with a hard cap before parsing. */
const MAX_BODY_BYTES = 8192;

function errorResponse(err: AgentToolError): NextResponse {
  return NextResponse.json(
    { ok: false, error: { code: err.code, message: err.message } },
    { status: err.status, headers: { "Cache-Control": "no-store" } }
  );
}

/** Only the code goes to the log: never the arguments, the result or a key. */
function failed(where: string, err: unknown): NextResponse {
  const error =
    err instanceof AgentToolError ? err : new AgentToolError(502, "upstream_error", "The agent tool call failed.");
  console.error(`[agent-tools] ${where} failed:`, error.code);
  return errorResponse(error);
}

async function requireMaintainer(): Promise<AgentToolError | null> {
  let account;
  try {
    account = await currentAccount();
  } catch (err) {
    const message = err instanceof CircleCallError ? err.message : "Circle session check failed.";
    return new AgentToolError(503, "unavailable", message);
  }
  if (!account) return new AgentToolError(401, "unauthorized", "Sign in to use agent tools.");
  if (!isMaintainer({ accountId: account.accountId, email: account.email })) {
    return new AgentToolError(403, "forbidden", "Agent tools are open to maintainers for now.");
  }
  return null;
}

/** GET /api/console/agent-tools — the tools this site's key may call. */
export async function listAgentToolsRoute(): Promise<NextResponse> {
  if (!agentToolsConfigured()) {
    return errorResponse(new AgentToolError(503, "not_configured", "Agent tools are not configured on this site yet."));
  }
  const denied = await requireMaintainer();
  if (denied) return errorResponse(denied);
  try {
    const tools = await agentToolsClient().listTools();
    return NextResponse.json({ ok: true, tools }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return failed("list", err);
  }
}

/** POST /api/console/agent-tools/<agent>__<tool> with `{ "arguments": {…} }`. */
export async function callAgentToolRoute(req: NextRequest, name: string): Promise<NextResponse> {
  if (!sameOrigin(req)) {
    return errorResponse(new AgentToolError(403, "forbidden", "Cross-site requests are not accepted."));
  }
  if (!agentToolsConfigured()) {
    return errorResponse(new AgentToolError(503, "not_configured", "Agent tools are not configured on this site yet."));
  }
  const denied = await requireMaintainer();
  if (denied) return errorResponse(denied);

  const declared = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return errorResponse(new AgentToolError(413, "bad_request", "The request body is too large."));
  }
  const text = await req.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    return errorResponse(new AgentToolError(413, "bad_request", "The request body is too large."));
  }
  const parsed = parseCallBody(text);
  if (!parsed.ok) return errorResponse(parsed.error);

  try {
    const result = await agentToolsClient().callTool(name, parsed.args);
    return NextResponse.json({ ok: true, result }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return failed("call", err);
  }
}
