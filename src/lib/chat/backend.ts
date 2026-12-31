/** Server-only adapter that fronts the chat UI to the yazhi-api backend.
    THIS FILE IS THE SINGLE INTEGRATION POINT FOR yazhi-api.

    Contract: yazhi-api `docs/api/chat-completions-streaming.md` (the Yazhi
    Bridge edge, OpenAI-compatible Chat Completions):
      POST {YAZHI_API_URL}{YAZHI_CHAT_PATH}
      body: { model, messages, stream: true, metadata?: { agent }, user? }
      headers: Authorization: Bearer {YAZHI_API_KEY}   (app-scoped key, agent:run)
               x-yazhi-language: ta | en | hi           (only when the user chose one)
      response: SSE — text deltas, a `yazhi` object naming the answering agent
                on the first chunk, `event: error` on failure, `data: [DONE]`
                on success only.

    The route handler re-streams this to the browser as NDJSON lines of
    ChatChunk. The contract itself (parsing, agent ids, error bodies) lives
    in ./bridge.ts, which is tested without a server. */

import type { Agent, ChatChunk } from "./types";
import { bridgeAgentFor, createSseDecoder, describeUpstreamError, type BridgeEvent } from "./bridge";

const YAZHI_API_URL = process.env.YAZHI_API_URL;
const YAZHI_API_KEY = process.env.YAZHI_API_KEY;
const YAZHI_CHAT_PATH = process.env.YAZHI_CHAT_PATH ?? "/v1/chat/completions";

const encoder = new TextEncoder();

function errorStream(message: string): ReadableStream<Uint8Array> {
  const chunk: ChatChunk = { error: message };
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(JSON.stringify(chunk) + "\n"));
      controller.close();
    },
  });
}

/** One Bridge event as the NDJSON ChatChunk the browser reads. */
function toChunk(event: BridgeEvent): ChatChunk {
  switch (event.kind) {
    case "text":
      return { text: event.text };
    case "agent":
      return { agent: event.agent };
    case "error":
      return { error: event.message };
    case "done":
      return { done: true };
  }
}

type Turn = { role: "user" | "assistant"; content: string };

export async function streamFromBackend({
  agent,
  messages,
  language,
}: {
  agent: Agent;
  messages: Turn[];
  language?: string;
}): Promise<ReadableStream<Uint8Array>> {
  return streamCompletion({
    model: agent.model,
    systemPrompt: agent.systemPrompt,
    messages,
    agentId: agent.provider === "adhan" ? bridgeAgentFor(agent.id) : undefined,
    language,
  });
}

/** Stream one completion from yazhi-api. `user` is an opaque caller id
    (e.g. a Circle account id) passed through for attribution only.
    `agentId` is a yazhi-api `agent_name_id` (see bridge.ts), sent as
    `metadata.agent`; `language` is the user's chosen locale, sent as
    `x-yazhi-language`; `metadata` carries optional harness attributes such
    as `adapter` and `mode`. */
export async function streamCompletion({
  model,
  systemPrompt,
  messages,
  user,
  agentId,
  language,
  metadata,
}: {
  model: string;
  systemPrompt: string;
  messages: Turn[];
  user?: string;
  agentId?: string;
  language?: string;
  metadata?: Record<string, string>;
}): Promise<ReadableStream<Uint8Array>> {
  if (!YAZHI_API_URL) {
    return errorStream(
      "Chat is not configured yet — set YAZHI_API_URL (and YAZHI_API_KEY) in your .env to connect the yazhi-api backend. See .env.example."
    );
  }

  const mergedMetadata =
    agentId || metadata
      ? { ...(metadata ?? {}), ...(agentId ? { agent: agentId } : {}) }
      : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(`${YAZHI_API_URL}${YAZHI_CHAT_PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...(YAZHI_API_KEY ? { Authorization: `Bearer ${YAZHI_API_KEY}` } : {}),
        ...(language ? { "x-yazhi-language": language } : {}),
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        stream: true,
        ...(user ? { user } : {}),
        ...(mergedMetadata ? { metadata: mergedMetadata } : {}),
      }),
    });
  } catch {
    return errorStream("yazhi-api is unreachable right now — try again shortly.");
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    return errorStream(describeUpstreamError(upstream.status, detail || upstream.statusText));
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  const sse = createSseDecoder();
  const emit = (controller: ReadableStreamDefaultController<Uint8Array>, events: BridgeEvent[]) => {
    for (const event of events) {
      controller.enqueue(encoder.encode(JSON.stringify(toChunk(event)) + "\n"));
    }
  };

  return new ReadableStream({
    async pull(controller) {
      // Keep reading until a read yields an event: a pull that enqueues
      // nothing is not called again, so a keepalive comment or a partial
      // frame would otherwise stall the browser's stream.
      for (;;) {
        let result: ReadableStreamReadResult<Uint8Array>;
        try {
          result = await reader.read();
        } catch {
          emit(controller, sse.end());
          controller.close();
          return;
        }
        if (result.done) {
          emit(controller, [...sse.push(decoder.decode()), ...sse.end()]);
          controller.close();
          return;
        }
        const events = sse.push(decoder.decode(result.value, { stream: true }));
        if (!events.length) continue;
        emit(controller, events);
        if (events.some((event) => event.kind === "done" || event.kind === "error")) {
          reader.cancel().catch(() => {});
          controller.close();
        }
        return;
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
}
