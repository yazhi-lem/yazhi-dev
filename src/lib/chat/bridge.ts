/** Yazhi Bridge, client half: the pure parts of talking to yazhi-api's
    `POST /v1/chat/completions` edge (yazhi-api
    `docs/api/chat-completions-streaming.md`).

    No env, no fetch, no Next: `backend.ts` owns the network call and this
    file owns the contract, so it can be tested with `node --test` alone.

    What the edge sends, and what we do with it:
      - `data: {choices:[{delta:{content}}]}`   → text
      - first chunk's `yazhi: {agent, run_id}`  → which agent answered (§3.4)
      - `event: error` + `data: {error:{…}}`    → a failure, never a silent end (§4.2)
      - `data: [DONE]`                          → success; only sent on success (§3.2)
      - `: keepalive` comments                   → ignored (§6)
    A stream that ends without `[DONE]` or an error is a failure too: the
    connection dropped mid-answer and the user must not read it as complete. */

/** yazhi-dev agent id → yazhi-api `agent_name_id`, sent as `metadata.agent`.
    Only Yazhi's own Adhan agents are here; guest agents on outside models
    never get a yazhi-api agent id. */
export const BRIDGE_AGENT_IDS: Readonly<Record<string, string>> = Object.freeze({
  pulavar: "avai",
  nyaya: "nyaya",
  kural: "kural",
  guru: "guru",
  annachi: "annachi",
});

/** The yazhi-api agent for a yazhi-dev agent id, or undefined when the
    agent does not run on yazhi-api. */
export function bridgeAgentFor(agentId: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(BRIDGE_AGENT_IDS, agentId)
    ? BRIDGE_AGENT_IDS[agentId]
    : undefined;
}

/** yazhi-api agents that run as the signed-in person, under the `yazhi-dev`
    Circle app's agent list — never under the shared server key. yazhi-api
    enables exactly these on that app (`circle/accounts/bootstrap.py`), so
    the two lists move together. */
export const CIRCLE_AGENT_IDS: ReadonlySet<string> = new Set(["guru", "nyaya"]);

/** Languages yazhi-api answers in (`x-yazhi-language`). */
export const ANSWER_LANGUAGES: ReadonlySet<string> = new Set(["ta", "en", "hi"]);

/** The language an answer is asked for: the one the Ask screen sent, when
    yazhi-api answers in it, else the site's locale cookie, else none.

    The workspace toggle (`yazhi-ws-lang`) and the site cookie
    (`yazhi-locale`) are separate choices, and on /guru and /nyaya the screen
    shows the toggle's language, so its choice wins. Telugu is not one of
    yazhi-api's languages yet, so a Telugu screen falls back to the cookie. */
export function answerLanguage(sent: unknown, cookieLocale: string | undefined): string | undefined {
  if (typeof sent === "string" && ANSWER_LANGUAGES.has(sent)) return sent;
  return cookieLocale;
}

export const SIGN_IN_REQUIRED_MESSAGE =
  "Sign in to Yazhi Circle to ask this agent — answers run on your own account.";

/** Which bearer a Bridge call carries, or why there is none.

    A Circle agent takes the person's session token and nothing else: falling
    back to the shared key would run the question as the site, not the
    person, and skip the app's agent list. Every other agent keeps the
    server key. */
export function bridgeCredential({
  agentId,
  sessionToken,
  serviceKey,
}: {
  agentId?: string;
  sessionToken?: string | null;
  serviceKey?: string;
}): { bearer?: string } | { signInRequired: true } {
  if (agentId && CIRCLE_AGENT_IDS.has(agentId)) {
    return sessionToken ? { bearer: sessionToken } : { signInRequired: true };
  }
  return serviceKey ? { bearer: serviceKey } : {};
}

export type BridgeEvent =
  | { kind: "text"; text: string }
  | { kind: "agent"; agent: string; runId?: string }
  | { kind: "error"; message: string }
  | { kind: "done" };

export const CUT_OFF_MESSAGE =
  "The answer was cut off before it finished. Please try again.";

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The human sentence from an edge error object `{code, message, ref?}`. */
function errorSentence(error: unknown, fallback: string): string {
  if (typeof error === "string" && error.trim()) return error.trim().slice(0, 300);
  if (!isObject(error)) return fallback;
  const message = typeof error.message === "string" ? error.message.trim() : "";
  const code = typeof error.code === "string" ? error.code : "";
  const ref = typeof error.ref === "string" && error.ref ? ` (ref ${error.ref})` : "";
  const text = message || code || fallback;
  return `${text}${ref}`.slice(0, 300);
}

/** Decode one SSE event block (lines between blank lines). */
function decodeBlock(block: string): BridgeEvent[] {
  let eventName = "";
  const data: string[] = [];
  for (const raw of block.split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (!line || line.startsWith(":")) continue;
    if (line.startsWith("event:")) eventName = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
  }
  if (data.length === 0) return [];
  const payload = data.join("\n").trim();
  if (payload === "[DONE]") return [{ kind: "done" }];

  let json: unknown;
  try {
    json = JSON.parse(payload);
  } catch {
    return eventName === "error"
      ? [{ kind: "error", message: "yazhi-api reported an error." }]
      : [];
  }
  if (!isObject(json)) return [];

  if (eventName === "error" || isObject(json.error) || typeof json.error === "string") {
    return [{ kind: "error", message: errorSentence(json.error, "yazhi-api reported an error.") }];
  }

  const out: BridgeEvent[] = [];
  const yazhi = json.yazhi;
  if (isObject(yazhi) && typeof yazhi.agent === "string" && yazhi.agent) {
    out.push({
      kind: "agent",
      agent: yazhi.agent,
      ...(typeof yazhi.run_id === "string" && yazhi.run_id ? { runId: yazhi.run_id } : {}),
    });
  }
  const choices = Array.isArray(json.choices) ? json.choices : [];
  const first = choices[0];
  const delta = isObject(first) && isObject(first.delta) ? first.delta : undefined;
  if (delta && typeof delta.content === "string" && delta.content) {
    out.push({ kind: "text", text: delta.content });
  }
  return out;
}

/** A stateful SSE decoder: feed it decoded text, get Bridge events back. */
export function createSseDecoder(): {
  push(text: string): BridgeEvent[];
  end(): BridgeEvent[];
} {
  let buffer = "";
  let finished = false;

  const drain = (final: boolean): BridgeEvent[] => {
    const normalized = buffer.replace(/\r\n/g, "\n");
    const blocks = normalized.split("\n\n");
    buffer = final ? "" : (blocks.pop() ?? "");
    const events: BridgeEvent[] = [];
    for (const block of blocks) {
      if (finished) break;
      for (const event of decodeBlock(block)) {
        if (finished) break;
        events.push(event);
        if (event.kind === "done" || event.kind === "error") finished = true;
      }
    }
    return events;
  };

  return {
    push(text: string): BridgeEvent[] {
      if (finished) return [];
      buffer += text;
      return drain(false);
    },
    end(): BridgeEvent[] {
      const events = finished ? [] : drain(true);
      if (!finished) {
        finished = true;
        events.push({ kind: "error", message: CUT_OFF_MESSAGE });
      }
      return events;
    },
  };
}

/** A sentence for a non-2xx answer from the edge, from its JSON error body
    `{error:{code,message,ref}}` (§4.1) when it sent one. */
export function describeUpstreamError(status: number, bodyText: string): string {
  let detail = "";
  try {
    const json: unknown = JSON.parse(bodyText);
    if (isObject(json) && json.error !== undefined) {
      detail = errorSentence(json.error, "");
    }
  } catch {
    detail = bodyText.trim().slice(0, 300);
  }
  return `yazhi-api answered ${status}${detail ? `: ${detail}` : ""}`;
}

/** The sentence for a non-2xx answer, in the terms the person can act on.

    A Circle agent only ever reaches yazhi-api with the person's own session
    (see `bridgeCredential`), so a 401 there means yazhi-api no longer
    accepts that session: revoked, rotated in another tab, or expired before
    its cookie did. That is a sign-in, not an outage, so it becomes the same
    sentence as a missing session and the Ask screens offer Sign in instead
    of repeating "yazhi-api answered 401". A 403 stays as it is: the person
    is signed in but the app does not allow this agent, and signing in again
    would not change that. */
export function upstreamFailure({
  status,
  bodyText,
  agentId,
}: {
  status: number;
  bodyText: string;
  agentId?: string;
}): string {
  if (status === 401 && agentId && CIRCLE_AGENT_IDS.has(agentId)) {
    return SIGN_IN_REQUIRED_MESSAGE;
  }
  return describeUpstreamError(status, bodyText);
}
