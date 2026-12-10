"use client";
/** The health lamp in the console's top bar.

    One read of `GET /api/console/monitoring`, mapped to the four words the bar
    can honestly say: `Healthy`, `Degraded`, `No API`, `Unavailable`. It never
    touches `/overview` — the bar is on every page, and an insight read there
    would mean an extra gated call per navigation — and it invents nothing: no
    port, no "local", no probe it cannot make.

    This is its own request rather than a share of `useConsoleReads()`, because a
    hook's state lives with its caller. On `/console` and `/console/health` that
    means two reads of the same route; folding both onto one console-level
    provider is the refactor this comment reserves. */

import { useEffect, useState } from "react";
import type { BadgeTone } from "@/components/console/console-ui";
import { read } from "@/lib/console/reads";
import { useConsoleSession } from "@/lib/console/session-client";

export interface HealthStatus {
  label: string;
  tone: BadgeTone;
  /** Feeds the pill's `title`: what the word actually means right now. */
  detail: string;
}

const CHECKING: HealthStatus = { label: "Checking", tone: "neutral", detail: "Reading service health." };

/** Only the two states the contract defines; anything else is Unavailable. */
const fromStatus = (status: string): HealthStatus => {
  const key = status.trim().toLowerCase();
  if (key === "ok") return { label: "Healthy", tone: "ok", detail: "yazhi-api reports the stack healthy." };
  if (key === "degraded") return { label: "Degraded", tone: "warn", detail: "yazhi-api reports the stack degraded." };
  return { label: "Unavailable", tone: "neutral", detail: "yazhi-api reported a health state this console does not know." };
};

export function useHealthStatus(): HealthStatus {
  const { state: session } = useConsoleSession();
  const operator = session.status === "signed-in" && session.caller.kind === "operator";
  const [fetched, setFetched] = useState<HealthStatus | null>(null);

  useEffect(() => {
    if (!operator) return;
    void (async () => {
      const next = await read("/api/console/monitoring", (body) => {
        const monitoring = typeof body.monitoring === "object" && body.monitoring !== null
          ? (body.monitoring as Record<string, unknown>) : {};
        const health = typeof monitoring.health === "object" && monitoring.health !== null
          ? (monitoring.health as Record<string, unknown>) : {};
        return typeof health.status === "string" ? health.status : "";
      });
      if (next.status === "ready") setFetched(fromStatus(next.data));
      else if (next.status === "error") {
        setFetched(next.code === "not_configured"
          ? { label: "No API", tone: "neutral", detail: "This deployment has no yazhi-api connected." }
          : { label: "Unavailable", tone: "risk", detail: next.message });
      }
    })();
  }, [operator]);

  if (session.status === "loading") return CHECKING;
  if (session.status === "error") {
    return { label: "Unavailable", tone: "risk", detail: session.message };
  }
  if (!operator) {
    return { label: "Unavailable", tone: "neutral", detail: "Service health needs an operator key." };
  }
  return fetched ?? CHECKING;
}
