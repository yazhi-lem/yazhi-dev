import "server-only";

/** The server's door to yazhi-api's agent tools (the Yazhi Bridge's MCP
    route). Reads the environment at call time, so nothing is baked into a
    bundle. The key never leaves this module. */

import { AgentToolError, createMcpClient, type McpClient } from "./mcp";

export { AgentToolError, parseCallBody, type AgentTool, type AgentToolResult } from "./mcp";

export function agentToolsConfigured(): boolean {
  return Boolean(process.env.YAZHI_API_URL?.trim() && process.env.YAZHI_API_KEY?.trim());
}

export function agentToolsClient(): McpClient {
  const base = process.env.YAZHI_API_URL?.trim();
  const apiKey = process.env.YAZHI_API_KEY?.trim();
  if (!base || !apiKey) {
    throw new AgentToolError(503, "not_configured", "Agent tools are not configured on this site yet.");
  }
  // where yazhi-api serves MCP; override only for a proxy in front of it
  const path = process.env.YAZHI_MCP_PATH?.trim() || "/mcp";
  return createMcpClient({ endpoint: base.replace(/\/+$/, "") + path, apiKey });
}
