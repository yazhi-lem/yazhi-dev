/** @yazhi/bubble — the Bubble UI and the data a bubble is made of.
 *
 *  `./ui` is the UI: a small, calm set built from Material 3 roles, the
 *  shadcn/ui Bubble composition and the Guru shell. Import it from here:
 *
 *    import { Bubble, Message, Button } from "@yazhi/bubble";
 *    import "@yazhi/bubble/ui/ui.css";
 *
 *  The rest of this barrel is the non-visual half — manifests, runtimes,
 *  agents, starters, karupporul, theme keys and colour mode — which the API
 *  and the server routes use and which never renders.
 *
 *  The old Bubble UI is parked at `@yazhi/bubble/parked`; see PARKED.md.
 */

/* ------------------------------------------------------------------- UI */
export * from "./ui";

/* ------------------------------------------------------------- manifest */
export { BUBBLE_SCHEMA, validateManifest, effectiveSystemPrompt, withFivePosture, type BubbleManifest, type BubbleRuntime, type BubbleMessage } from "./lib/manifest";
export { STARTER_BUBBLES } from "./lib/starters";
/* API kernel (agent: api-kernel) — manifest v1 + semver helpers */
export { BUBBLE_SCHEMA_V1, validateManifestV1, checkManifest, isLanguageTag, languageMatches, type BubbleManifestV1, type AnyBubbleManifest, type ManifestCheck, type ManifestNote, type ManifestNoteLevel, type BubblePermission, type BubbleSize } from "./lib/manifest";
export { compareVersion, bumpVersion, isVersion, parseVersion, latestVersion, versionDelta, isValidBubbleName, manifestSizeBytes, versionLabel, MAX_MANIFEST_BYTES, type BumpKind, type ParsedVersion } from "./lib/bubble";

/* ---------------------------------------------------------------- data */
export { KARUPPORUL, KARU_BY_KEY, KARU_CATEGORIES, KARU_SOURCES, KARU_DRAFT, type TinaiKaru, type KaruCategory } from "./lib/karupporul";
export { YAZHI_AGENTS } from "./lib/agents";
export type { Agent } from "./lib/agent-types";
export { TINAI_KEYS, type ThinaiKey } from "./tinai/keys";

/* ---------------------------------------------------------------- mode */
export { useColorMode, setColorMode, onColorModeChange, type ColorMode } from "./mode";
export { MODE_SCRIPT, MODE_KEY } from "./mode-script";
