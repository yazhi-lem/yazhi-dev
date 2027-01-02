import type { Agent, Provider } from "./types";
import { YAZHI_AGENTS } from "@yazhi/bubble/lib/agents";

/** Agent registry. Every agent is Yazhi's own and runs on Adhan through
    yazhi-api. There are no agents on outside models: yazhi-api refuses a
    foreign model, so listing one here would offer something that cannot run. */

export const PROVIDER_META: Record<
  Provider,
  { label: string; tagline: string; accent: string; dot: string }
> = {
  adhan: {
    label: "Adhan",
    tagline: "Yazhi",
    accent: "#d3b36a",
    dot: "bg-[#d3b36a]",
  },
};

export const AGENTS: Agent[] = [...YAZHI_AGENTS];

export const AGENT_BY_ID: Record<string, Agent> = Object.fromEntries(
  AGENTS.map((a) => [a.id, a])
);

export function getAgent(id: string): Agent | undefined {
  // Object.hasOwn: plain lookup would return inherited members such as
  // Object.prototype.constructor for the id "constructor".
  return typeof id === "string" && Object.hasOwn(AGENT_BY_ID, id) ? AGENT_BY_ID[id] : undefined;
}
