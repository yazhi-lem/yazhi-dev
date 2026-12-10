/** The Console's navigation, as data: the rail renders this list, the tests
    read it, and the mobile drawer (M1-S2b) will render the same one.

    An item whose page does not exist yet carries `ready: false` and renders
    as inert text with a "Soon" marker, so the shell never links to a 404;
    `scripts/console-shell.test.mjs` fails if a ready item has no page. Labels
    are sentence case (only eyebrows are uppercase); Tamil labels arrive with
    native review, not before. */

/** Icon names the rail draws. The glyphs are in `ConsoleIcon`, taken from
    `packages/bubble/design-system/assets/Icons` — no icon library is added. */
export type ConsoleNavIcon =
  | "layers"
  | "book"
  | "practice"
  | "lock"
  | "look"
  | "parcel"
  | "person"
  | "document"
  | "settings"
  | "glossary"
  | "draft"
  | "back"
  | "deeper"
  | "server";

export type ConsoleNavItem = {
  /** Stable id, also the handle the tests use. */
  id: string;
  label: string;
  href: string;
  icon: ConsoleNavIcon;
  /** False until the route exists; the item renders as text, not a link. */
  ready: boolean;
};

export type ConsoleNavSection = {
  id: "workspace" | "build" | "manage";
  eyebrow: string;
  items: readonly ConsoleNavItem[];
};

export const CONSOLE_NAV: readonly ConsoleNavSection[] = [
  {
    id: "workspace",
    eyebrow: "WORKSPACE",
    items: [
      { id: "overview", label: "Overview", href: "/console", icon: "layers", ready: true },
      { id: "catalog", label: "Catalog", href: "/console/catalog", icon: "book", ready: false },
      { id: "corpus", label: "Corpus", href: "/console/corpus", icon: "draft", ready: true },
      { id: "playground", label: "Playground", href: "/console/playground", icon: "practice", ready: false },
    ],
  },
  {
    id: "build",
    eyebrow: "BUILD",
    items: [
      { id: "keys", label: "API keys", href: "/console/keys", icon: "lock", ready: false },
      { id: "usage", label: "Usage & credits", href: "/console/usage", icon: "look", ready: false },
      { id: "apps", label: "Apps", href: "/console/apps", icon: "parcel", ready: false },
    ],
  },
  {
    id: "manage",
    eyebrow: "MANAGE",
    items: [
      { id: "team", label: "Team & access", href: "/console/team", icon: "person", ready: false },
      { id: "audit", label: "Audit log", href: "/console/audit", icon: "document", ready: true },
      { id: "settings", label: "Settings", href: "/console/settings", icon: "settings", ready: false },
    ],
  },
];

export const CONSOLE_FOOTER_NAV: readonly ConsoleNavItem[] = [
  { id: "docs", label: "Documentation", href: "/console/docs", icon: "glossary", ready: false },
  { id: "health", label: "System health", href: "/console/health", icon: "server", ready: true },
];

/** Every item, for tests and for the rail and drawer's single render loop. */
export const CONSOLE_NAV_ITEMS: readonly ConsoleNavItem[] = [
  ...CONSOLE_NAV.flatMap((section) => section.items),
  ...CONSOLE_FOOTER_NAV,
];

/** `/console` is a prefix of every other item, so it matches itself only. */
export function isActiveHref(pathname: string, href: string): boolean {
  if (href === "/console") return pathname === "/console" || pathname === "/console/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The current page's label, for the header breadcrumb. */
export function labelForPath(pathname: string): string {
  return CONSOLE_NAV_ITEMS.find((item) => isActiveHref(pathname, item.href))?.label ?? "Console";
}
