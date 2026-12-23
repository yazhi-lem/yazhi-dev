/** The Yazhi Bridge's MCP client: yazhi.dev's server calls yazhi-api's
    read-only agent tools at `POST {YAZHI_API_URL}/mcp`.

    Contract: yazhi-api docs/api/mcp.md. One JSON-RPC 2.0 message per POST
    (MCP "streamable HTTP", protocol 2025-06-18), Bearer key, no session. Tools
    are named `<agent>__<tool>`; Kural's knowledge-base lookup is
    `kural__kb_lookup`.

    This file is pure on purpose: no `server-only`, no `process.env`, no
    framework. The caller passes the endpoint, the key and `fetch`, so the
    whole protocol is testable with `node --test` alone. The only caller that
    holds the key is ./index.ts, which is server-only. The browser never sees
    the key, and this client never sends an Origin header (yazhi-api refuses
    any request that carries one). */

export const MCP_PROTOCOL_VERSION = "2025-06-18";

/** Arguments a caller may send to one tool, after `parseCallBody`. Capped
    well under yazhi-api's own 8 KiB gate so the edge never has to refuse. */
export const MAX_ARGUMENTS_BYTES = 4096;

/** Tool names as yazhi-api writes them: `<agent>__<tool>`, lower case. */
const TOOL_NAME = /^[a-z][a-z0-9]*__[a-z][a-z0-9_]*$/;

export type JsonObject = { [key: string]: unknown };

/** One tool, as yazhi.dev passes it to its own callers. */
export interface AgentTool {
  name: string;
  agent: string;
  tool: string;
  title: string;
  description: string;
  inputSchema: JsonObject;
}

/** What a tool returned. `isError` is a tool that ran and failed (its
    backend is not connected, or it refused the arguments); `message` is
    yazhi-api's one sentence for it. `data` is the parsed JSON result, or the
    raw text when it is not JSON, and `untrusted` is always true: results are
    data, never instructions. */
export type AgentToolResult =
  | { isError: false; data: unknown; untrusted: true }
  | { isError: true; message: string };

export type AgentToolErrorCode =
  | "not_configured"
  | "bad_request"
  | "unauthorized"
  | "forbidden"
  | "unknown_tool"
  | "rate_limited"
  | "unavailable"
  | "timeout"
  | "upstream_error";

/** The one typed failure of this module. `status` is what yazhi.dev's own
    route answers with; the message is safe to show (no host, key or body). */
export class AgentToolError extends Error {
  readonly status: number;
  readonly code: AgentToolErrorCode;
  /** yazhi-api's log reference for a failure it could not explain, so a
      maintainer can quote it; never anything else from upstream. */
  readonly ref?: string;
  constructor(status: number, code: AgentToolErrorCode, message: string, ref?: string) {
    super(message);
    this.name = "AgentToolError";
    this.status = status;
    this.code = code;
    if (ref) this.ref = ref;
  }
}

/** yazhi-api writes "(ref <hex>)" into an unexplained failure (docs/api/mcp.md). */
const UPSTREAM_REF = /\(ref ([0-9a-f]{6,32})\)/;

export interface McpClientOptions {
  /** the full URL of yazhi-api's MCP route, e.g. https://api.yazhi.in/mcp */
  endpoint: string;
  /** yazhi-api key; app-scoped keys see only their app's tools */
  apiKey: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export interface McpClient {
  listTools(): Promise<AgentTool[]>;
  callTool(name: string, args: JsonObject): Promise<AgentToolResult>;
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isToolName(name: string): boolean {
  return TOOL_NAME.test(name);
}

/** HTTP refusals from yazhi-api's edge, mapped to yazhi.dev's own status.
    401/403 from upstream are yazhi.dev's key, not the visitor, so they are
    answered as 502/503 configuration faults rather than passed through. */
export function failureForStatus(status: number): AgentToolError {
  switch (status) {
    case 400:
      return new AgentToolError(502, "upstream_error", "yazhi-api did not accept the request.");
    case 401:
      return new AgentToolError(503, "unauthorized", "yazhi-api did not accept this site's key.");
    case 403:
      return new AgentToolError(503, "forbidden", "This site's key is not allowed these tools.");
    case 413:
      return new AgentToolError(413, "bad_request", "The tool arguments are too large.");
    case 429:
      return new AgentToolError(429, "rate_limited", "yazhi-api is rate limiting this site. Try again shortly.");
    case 503:
      return new AgentToolError(503, "unavailable", "yazhi-api is unavailable right now.");
    case 504:
      return new AgentToolError(504, "timeout", "The tool took too long to answer.");
    default:
      return new AgentToolError(502, "upstream_error", `yazhi-api answered ${status}.`);
  }
}

/** JSON-RPC errors that come back with HTTP 200. -32602 is yazhi-api's
    answer for both an unknown tool and bad arguments; the message tells which. */
export function failureForRpcError(error: unknown, toolName?: string): AgentToolError {
  const code = isObject(error) && typeof error.code === "number" ? error.code : 0;
  const message = isObject(error) && typeof error.message === "string" ? error.message : "";
  if (code === -32602 && /unknown tool/i.test(message)) {
    const which = toolName ? `No tool ${toolName} is served here.` : "No such tool is served here.";
    return new AgentToolError(404, "unknown_tool", which);
  }
  if (code === -32602) return new AgentToolError(400, "bad_request", "The tool rejected these arguments.");
  const ref = UPSTREAM_REF.exec(message)?.[1];
  return ref
    ? new AgentToolError(502, "upstream_error", `yazhi-api could not run the tool (ref ${ref}).`, ref)
    : new AgentToolError(502, "upstream_error", "yazhi-api could not run the tool.");
}

/** Read the one JSON-RPC response out of a body. yazhi-api answers
    application/json; a server that answers text/event-stream is read too, by
    taking the first `data:` line, so the client works with other MCP servers. */
export function readRpcBody(contentType: string, text: string): unknown {
  let payload = text;
  if (contentType.includes("text/event-stream")) {
    const line = text.split(/\r?\n/).find((l) => l.startsWith("data:"));
    payload = line ? line.slice(5).trim() : "";
  }
  try {
    return JSON.parse(payload);
  } catch {
    throw new AgentToolError(502, "upstream_error", "yazhi-api sent a reply this site could not read.");
  }
}

/** `tools/list` result → AgentTool[]. Entries that are not well-formed are
    dropped rather than failing the whole list. */
export function parseToolsList(result: unknown): AgentTool[] {
  if (!isObject(result) || !Array.isArray(result.tools)) {
    throw new AgentToolError(502, "upstream_error", "yazhi-api sent a tool list this site could not read.");
  }
  const tools: AgentTool[] = [];
  for (const entry of result.tools) {
    if (!isObject(entry) || typeof entry.name !== "string" || !isToolName(entry.name)) continue;
    const [agent, tool] = entry.name.split("__", 2);
    tools.push({
      name: entry.name,
      agent,
      tool,
      title: typeof entry.title === "string" ? entry.title : entry.name,
      description: typeof entry.description === "string" ? entry.description : "",
      inputSchema: isObject(entry.inputSchema) ? entry.inputSchema : { type: "object" },
    });
  }
  return tools;
}

/** `tools/call` result → AgentToolResult. The text is JSON when the tool
    returned data; anything else is kept as text. */
export function parseToolCall(result: unknown): AgentToolResult {
  if (!isObject(result) || !Array.isArray(result.content)) {
    throw new AgentToolError(502, "upstream_error", "yazhi-api sent a tool result this site could not read.");
  }
  const text = result.content
    .filter((part): part is JsonObject => isObject(part) && part.type === "text" && typeof part.text === "string")
    .map((part) => part.text as string)
    .join("");
  if (result.isError === true) {
    return { isError: true, message: text || "The tool could not run." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { isError: false, data: text, untrusted: true };
  }
  // yazhi-api wraps a result in {type:"tool_output", trust, note, tool, data}
  // (docs/api/mcp.md §3.1). Unwrap it; a bare result from an older API or
  // another server is read as is. Either way the data is untrusted: never
  // put it in front of a model without a data wrapper of your own.
  if (isObject(parsed) && parsed.type === "tool_output" && "data" in parsed) {
    return { isError: false, data: parsed.data, untrusted: true };
  }
  return { isError: false, data: parsed, untrusted: true };
}

/** Validate a visitor's request body for one call: `{ "arguments": {…} }`,
    or an empty body for no arguments. */
export function parseCallBody(body: string): { ok: true; args: JsonObject } | { ok: false; error: AgentToolError } {
  if (!body.trim()) return { ok: true, args: {} };
  if (new TextEncoder().encode(body).byteLength > MAX_ARGUMENTS_BYTES + 32) {
    return { ok: false, error: new AgentToolError(413, "bad_request", `Tool arguments are at most ${MAX_ARGUMENTS_BYTES} bytes.`) };
  }
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return { ok: false, error: new AgentToolError(400, "bad_request", "The body is not JSON.") };
  }
  if (!isObject(value)) {
    return { ok: false, error: new AgentToolError(400, "bad_request", 'The body must be { "arguments": { … } }.') };
  }
  const args = value.arguments ?? {};
  if (!isObject(args)) {
    return { ok: false, error: new AgentToolError(400, "bad_request", "arguments must be an object.") };
  }
  if (new TextEncoder().encode(JSON.stringify(args)).byteLength > MAX_ARGUMENTS_BYTES) {
    return { ok: false, error: new AgentToolError(413, "bad_request", `Tool arguments are at most ${MAX_ARGUMENTS_BYTES} bytes.`) };
  }
  return { ok: true, args };
}

export function createMcpClient(options: McpClientOptions): McpClient {
  const doFetch = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? 30_000;
  let nextId = 1;

  async function rpc(method: string, params: JsonObject, toolName?: string): Promise<unknown> {
    const id = nextId++;
    let response: Response;
    try {
      response = await doFetch(options.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${options.apiKey}`,
          "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
        },
        body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch (err) {
      if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
        throw new AgentToolError(504, "timeout", "The tool took too long to answer.");
      }
      throw new AgentToolError(503, "unavailable", "yazhi-api could not be reached.");
    }
    if (!response.ok) throw failureForStatus(response.status);
    const reply = readRpcBody(response.headers.get("content-type") ?? "", await response.text());
    if (!isObject(reply)) throw new AgentToolError(502, "upstream_error", "yazhi-api sent a reply this site could not read.");
    if (reply.error !== undefined) throw failureForRpcError(reply.error, toolName);
    return reply.result;
  }

  return {
    async listTools() {
      return parseToolsList(await rpc("tools/list", {}));
    },
    async callTool(name, args) {
      if (!isToolName(name)) throw new AgentToolError(404, "unknown_tool", "No such tool is served here.");
      return parseToolCall(await rpc("tools/call", { name, arguments: args }, name));
    },
  };
}
