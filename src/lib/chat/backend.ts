/** Server-only adapter that fronts the chat UI to the yazhi-api backend.
    THIS FILE IS THE SINGLE INTEGRATION POINT FOR yazhi-api.

    Contract: yazhi-api `docs/api/chat-completions-streaming.md` (the Yazhi
    Bridge edge, OpenAI-compatible Chat Completions):
      POST {YAZHI_API_URL}{YAZHI_CHAT_PATH}
      body: { model, messages, stream: true, metadata?: { agent }, user? }
      headers: Authorization: Bearer {credential}     (see bridgeCredential:
               the person's Circle session for Guru and Nyaya, the
               app-scoped YAZHI_API_KEY for the rest)
               x-yazhi-language: ta | en | hi           (only when the user chose one)
      response: SSE — text deltas, a `yazhi` object naming the answering agent
                on the first chunk, `event: error` on failure, `data: [DONE]`
                on success only.

    The route handler re-streams this to the browser as NDJSON lines of
    ChatChunk. The contract itself (parsing, agent ids, error bodies) lives
    in ./bridge.ts, which is tested without a server. */

import type { Agent, ChatChunk } from "./types";
import {
  CIRCLE_AGENT_IDS,
  SIGN_IN_REQUIRED_MESSAGE,
  bridgeAgentFor,
  bridgeCredential,
  createSseDecoder,
  upstreamFailure,
  type BridgeEvent,
} from "./bridge";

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
  sessionToken,
  onSessionRejected,
}: {
  agent: Agent;
  messages: Turn[];
  language?: string;
  /** The person's Circle access token, when signed in. */
  sessionToken?: string | null;
  /** Called when yazhi-api refuses that session (a 401 for a Circle agent). */
  onSessionRejected?: () => Promise<void> | void;
}): Promise<ReadableStream<Uint8Array>> {
  return streamCompletion({
    model: agent.model,
    systemPrompt: agent.systemPrompt,
    messages,
    agentId: agent.provider === "adhan" ? bridgeAgentFor(agent.id) : undefined,
    language,
    sessionToken,
    onSessionRejected,
  });
}

/** Stream one completion from yazhi-api. `user` is an opaque caller id
    (e.g. a Circle account id) passed through for attribution only.
    `agentId` is a yazhi-api `agent_name_id` (see bridge.ts), sent as
    `metadata.agent`; `language` is the user's chosen locale, sent as
    `x-yazhi-language`. */
export async function streamCompletion({
  model,
  systemPrompt,
  messages,
  user,
  agentId,
  language,
  sessionToken,
  onSessionRejected,
}: {
  model: string;
  systemPrompt: string;
  messages: Turn[];
  user?: string;
  agentId?: string;
  language?: string;
  sessionToken?: string | null;
  onSessionRejected?: () => Promise<void> | void;
}): Promise<ReadableStream<Uint8Array>> {
  if (!YAZHI_API_URL) {
    return errorStream(
      "Chat is not configured yet — set YAZHI_API_URL (and YAZHI_API_KEY) in your .env to connect the yazhi-api backend. See .env.example."
    );
  }

  const credential = bridgeCredential({ agentId, sessionToken, serviceKey: YAZHI_API_KEY });
  if ("signInRequired" in credential) {
    // No call at all: a Circle agent never runs on the shared key.
    return errorStream(SIGN_IN_REQUIRED_MESSAGE);
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${YAZHI_API_URL}${YAZHI_CHAT_PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...(credential.bearer ? { Authorization: `Bearer ${credential.bearer}` } : {}),
        ...(language ? { "x-yazhi-language": language } : {}),
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        stream: true,
        ...(user ? { user } : {}),
        ...(agentId ? { metadata: { agent: agentId } } : {}),
      }),
    });
  } catch {
    return errorStream("yazhi-api is unreachable right now — try again shortly.");
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    if (upstream.status === 401 && sessionToken && agentId && CIRCLE_AGENT_IDS.has(agentId)) {
      // The person's own session was refused: let the caller drop it.
      await Promise.resolve(onSessionRejected?.()).catch(() => {});
    }
    return errorStream(
      upstreamFailure({ status: upstream.status, bodyText: detail || upstream.statusText, agentId })
    );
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
