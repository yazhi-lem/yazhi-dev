import "server-only";

/** The builder hub's read of the registry, on the server.

    Same in-process path as the /app tray (`registry-server.ts`), but the hub
    keeps the failure visible: an empty registry and an unreachable registry
    are different answers, and the page says which (AGENTS.md: do not hide a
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
  try {
    const client = createClient(
      async () => (await import("@/lib/api/ports-local")).localPort(),
      { attempts: 1, baseDelayMs: 0 }
    );
    const page = await Promise.race([
      client.listBubbles(listQuery),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS)),
    ]);
    if (!page) return { state: "error", reason: "timeout" };
    const bubbles = page.bubbles.filter((b) => b.visibility === "public" && Boolean(b.manifest));
    return { state: "ok", bubbles, more: Boolean(page.nextPageToken) };
  } catch {
    return { state: "error", reason: "unavailable" };
  }
}

/** The languages a version declares: v1 carries `languages`; a v0 manifest
    has none, so it lists nothing rather than guessing. */
export function bubbleLanguages(version: BubbleVersion): string[] {
  const m = version.manifest;
  return m.schema === "yazhi.bubble/v1" ? m.languages : [];
}
