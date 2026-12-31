import "server-only";

/** The builder hub's read of the registry, on the server.

    Reads the registry in-process through the typed client, and keeps the
    failure visible: an empty registry and an unreachable registry are
    different answers, and the page says which (AGENTS.md: do not hide a
    backend failure behind a friendly notice). */

import { createClient } from "@/lib/api/client";
import type { BubbleVersion, ListBubblesQuery } from "@/lib/api/types";

const TIMEOUT_MS = 2000;
const PAGE_SIZE = 60;

export type HubResult =
  | { state: "ok"; bubbles: BubbleVersion[]; more: boolean }
  | { state: "error"; reason: "timeout" | "unavailable" };

export interface HubQuery {
  lang?: string;
  q?: string;
}

export async function hubBubbles(query: HubQuery): Promise<HubResult> {
  const listQuery: ListBubblesQuery = {
    status: "published",
    pageSize: PAGE_SIZE,
    ...(query.lang ? { lang: query.lang } : {}),
    ...(query.q ? { q: query.q } : {}),
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const client = createClient(
      async () => (await import("@/lib/api/ports-local")).localPort(),
      { attempts: 1, baseDelayMs: 0 }
    );
    // The timer bounds the page, not the call: no AbortSignal is passed
    // because the in-process port ignores call options
    // (src/lib/api/local-port.ts, `void opts`) and the memory store's list is
    // a bounded synchronous read. Real cancellation belongs in the port —
    // above all the gRPC port, once yazhi-api's YazhiBubbles is wired.
    const page = await Promise.race([
      client.listBubbles(listQuery),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), TIMEOUT_MS);
      }),
    ]);
    if (!page) return { state: "error", reason: "timeout" };
    const bubbles = page.bubbles.filter((b) => b.visibility === "public" && Boolean(b.manifest));
    return { state: "ok", bubbles, more: Boolean(page.nextPageToken) };
  } catch {
    return { state: "error", reason: "unavailable" };
  } finally {
    // one timer per request otherwise, left running after a fast answer
    if (timer) clearTimeout(timer);
  }
}

