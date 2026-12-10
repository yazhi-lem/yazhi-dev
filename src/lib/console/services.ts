/** The four Yazhi services, as the console names them on the overview.

    Copy only — no metrics, no runtime, no ports. The wording follows the facts
    the app identities carry in `packages/bubble/src/pages/catalog.ts` (Avai:
    Tamil literature and grammar; Guru: maths, science and English through Tamil;
    Nyaya: what the law says with its section; Yazh: language and expression),
    restated here rather than imported across the package boundary, and in English
    only: their Tamil names wait for native review, as console copy always does.

    `accent` names one of the console's own identity token pairs — violet for
    Avai, teal for Guru, gold for Nyaya, blue for Yazh, exactly the mapping the v3
    specification gives. `SERVICE_TONES` holds the literal classes because Tailwind
    cannot build a class name at runtime, and the container pairs are the ones the
    a11y suite measures in both palettes.

    `href` is honest: `/console/corpus` is where a service's source material
    actually lives. A per-service page does not exist yet — `/console/catalog` is
    still `ready: false` — so four cards point at one real destination rather than
    four invented ones. */

export type ServiceAccent = "secondary" | "tertiary" | "gold" | "blue";

export interface ConsoleService {
  id: "avai" | "guru" | "nyaya" | "yazh";
  name: string;
  tagline: string;
  description: string;
  accent: ServiceAccent;
  href: string;
}

export const CONSOLE_SERVICES: readonly ConsoleService[] = [
  {
    id: "avai",
    name: "Avai",
    tagline: "Reason & create",
    description: "Tamil literature, grammar and usage — every claim with its source.",
    accent: "secondary",
    href: "/console/corpus",
  },
  {
    id: "guru",
    name: "Guru",
    tagline: "Learn & discover",
    description: "Maths, science and English through Tamil — hints, never answers.",
    accent: "tertiary",
    href: "/console/corpus",
  },
  {
    id: "nyaya",
    name: "Nyaya",
    tagline: "Understand the law",
    description: "What the law says, in Tamil — with the section it comes from.",
    accent: "gold",
    href: "/console/corpus",
  },
  {
    id: "yazh",
    name: "Yazh",
    tagline: "Language & expression",
    description: "Native Tamil and Indic fluency — speech, translation and conversation.",
    accent: "blue",
    href: "/console/corpus",
  },
];

/** Literal classes per accent; only the initial chip carries the identity. */
export const SERVICE_TONES: Record<ServiceAccent, string> = {
  secondary: "bg-console-secondary-container text-console-on-secondary-container",
  tertiary: "bg-console-tertiary-container text-console-on-tertiary-container",
  gold: "bg-console-gold-container text-console-on-gold-container",
  blue: "bg-console-blue-container text-console-on-blue-container",
};
