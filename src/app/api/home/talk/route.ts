import { NextRequest, NextResponse } from "next/server";
import { streamCompletion } from "@/lib/chat/backend";
import { sameOrigin } from "@/lib/circle/session";
import {
  HOME_HARNESS_ADAPTER,
  HOME_HARNESS_AGENT,
  HOME_HARNESS_MODE,
  HOME_HARNESS_MODEL,
  HOME_HARNESS_PROMPT_VERSION,
  buildHomeHarnessSystemPrompt,
  detectQueryLanguage,
  isValidLanguageTag,
  type HomeTurn,
} from "@/lib/home-harness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;
const MAX_TURNS = 8;
const MAX_TURN_CHARS = 800;

type HomeTalkRequestBody = {
  messages?: unknown;
  contract?: {
    language?: unknown;
  };
};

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

/** Thin server-side proxy from the Home Talk stage to `yazhi-api`'s generic
    `yazhi` agent (`HarnessAgent` / `yazhi-harness`) in Agam welcoming mode.
    Keeps `YAZHI_API_KEY` strictly on the server; returns 503 when `YAZHI_API_URL`
    is not configured so the client can try a local sovereign device server or
    fall back honestly to `homeReply`. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }

  if (!process.env.YAZHI_API_URL) {
    return NextResponse.json(
      { error: "yazhi-harness backend is not configured.", code: "not_configured" },
      { status: 503 },
    );
  }

  const rawBody = await readBoundedText(req, MAX_BODY_BYTES);
  if (rawBody === null) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 });
  }

  let body: HomeTalkRequestBody;
  try {
    body = JSON.parse(rawBody) as HomeTalkRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!Array.isArray(body.messages)) {
    return NextResponse.json({ error: "messages must be an array" }, { status: 400 });
  }

  const safeMessages: HomeTurn[] = body.messages
    .filter(
      (m): m is HomeTurn =>
        typeof m === "object" &&
        m !== null &&
        ((m as { role?: unknown }).role === "user" || (m as { role?: unknown }).role === "assistant") &&
        typeof (m as { content?: unknown }).content === "string",
    )
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_TURN_CHARS) }))
    .filter((m) => m.content.length > 0);

  const lastTurn = safeMessages[safeMessages.length - 1];
  if (!lastTurn || lastTurn.role !== "user") {
    return NextResponse.json({ error: "the last message must be the user's turn" }, { status: 400 });
  }

  const headerLang = req.headers.get("x-yazhi-language")?.trim().toLowerCase();
  const bodyLang =
    typeof body.contract?.language === "string"
      ? body.contract.language.trim().toLowerCase()
      : undefined;
  const preferredLanguage = isValidLanguageTag(headerLang)
    ? headerLang
    : isValidLanguageTag(bodyLang)
      ? bodyLang
      : undefined;

  const contract = detectQueryLanguage(lastTurn.content, preferredLanguage);
  const systemPrompt = buildHomeHarnessSystemPrompt(contract);

  const stream = await streamCompletion({
    model: HOME_HARNESS_MODEL,
    systemPrompt,
    messages: safeMessages,
    agentId: HOME_HARNESS_AGENT,
    language: contract.answerLanguage.code,
    metadata: {
      adapter: HOME_HARNESS_ADAPTER,
      mode: HOME_HARNESS_MODE,
      language: contract.answerLanguage.code,
      script_language: contract.scriptLanguage,
      input_form: contract.inputForm,
      register: contract.register,
      thinking_language: contract.thinkingLanguage,
      prompt_version: HOME_HARNESS_PROMPT_VERSION,
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-cache",
    },
  });
}
