import { NextRequest, NextResponse } from "next/server";
import { getAgent } from "@/lib/chat/agents";
import { streamFromBackend } from "@/lib/chat/backend";
import { answerLanguage, bridgeAgentFor, CIRCLE_AGENT_IDS } from "@/lib/chat/bridge";
import { dropAccessToken, sameOrigin, sessionAccessToken } from "@/lib/circle/session";
import type { ChatRequest } from "@/lib/chat/types";
import { LOCALE_COOKIE, readLocaleFromCookies } from "@/lib/locale-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CHAT_BODY_BYTES = 64 * 1024;
const MAX_TURNS = 40;
const MAX_TURN_CHARS = 8000;

async function readBoundedText(req: NextRequest, limit: number): Promise<string | null> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

/** Streams a chat completion from the yazhi-api backend as NDJSON lines
    (ChatChunk). The system prompt for the agent is added here, server-side,
    so the client never needs to know persona details. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }

  const rawBody = await readBoundedText(req, MAX_CHAT_BODY_BYTES);
  if (rawBody === null) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 });
  }

  // `language` is optional and read as untrusted: answerLanguage() keeps only
  // a language yazhi-api answers in.
  let body: ChatRequest & { language?: unknown };
  try {
    body = JSON.parse(rawBody) as ChatRequest & { language?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const agent = getAgent(body.agentId);
  if (!agent) {
    return NextResponse.json({ error: `Unknown agent: ${body.agentId}` }, { status: 400 });
  }
  if (!Array.isArray(body.messages)) {
    return NextResponse.json({ error: "messages must be an array" }, { status: 400 });
  }
  const safeMessages = body.messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_TURN_CHARS) }));

  // Only a language the user chose: the Ask screen's own language when it
  // sent one yazhi-api answers in, else the site cookie. No cookie means no
  // preference, and the API never infers Tamil from an English default
  // (contract §2.3).
  const localeCookie = req.cookies.get(LOCALE_COOKIE)?.value;
  const language = answerLanguage(
    body.language,
    localeCookie ? readLocaleFromCookies(localeCookie) : undefined,
  );

  // Guru and Nyaya run as the signed-in person over Circle; their session is
  // read only for them, so no other agent's call ever carries it.
  const apiAgent = agent.provider === "adhan" ? bridgeAgentFor(agent.id) : undefined;
  let sessionToken: string | null = null;
  if (apiAgent && CIRCLE_AGENT_IDS.has(apiAgent)) {
    try {
      sessionToken = await sessionAccessToken();
    } catch {
      return NextResponse.json({ error: "Circle is unreachable right now — try again shortly." }, { status: 502 });
    }
  }

  const stream = await streamFromBackend({
    agent,
    messages: safeMessages,
    language,
    sessionToken,
    onSessionRejected: dropAccessToken,
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-cache",
    },
  });
}
