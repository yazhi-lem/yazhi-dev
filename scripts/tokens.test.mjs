/** Token-aliases contract test.
 *
 *  Guards the additive neutral names from the Bubble UI v1.0 (18 Nov 2026)
 *  ruling while the landscape names remain valid until the component
 *  migration (#0b). Reads the two shipped stylesheets as text, so it runs
 *  with no build step and catches a value or scope regression directly.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tokensCss = readFileSync(join(root, "packages/bubble/styles/tokens.css"), "utf8");
const bubbleCss = readFileSync(join(root, "packages/bubble/styles/bubble.css"), "utf8");

/** The first block whose selector matches, optionally containing `marker`.
 *  `.bubble-root` appears twice (a one-line `color-scheme` rule, then the
 *  token block); the marker picks the token block without relying on order. */
function block(css, selector, label, marker) {
  const re = new RegExp(selector.source, selector.flags.includes("g") ? selector.flags : `${selector.flags}g`);
  for (let match = re.exec(css); match !== null; match = re.exec(css)) {
    const open = css.indexOf("{", match.index);
    let depth = 0;
    for (let i = open; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") {
        depth--;
        if (depth === 0) {
          const body = css.slice(open + 1, i);
          if (!marker || body.includes(marker)) return body;
          re.lastIndex = i + 1;
          break;
        }
      }
    }
  }
  assert.fail(`missing ${label} block${marker ? ` containing ${marker}` : ""}`);
}

/** `--name: value;` declarations in a block, last value wins. */
function declarations(body) {
  const out = new Map();
  for (const match of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    out.set(match[1], match[2].trim());
  }
  return out;
}

const rootTokens = declarations(block(tokensCss, /^:root\s*\{/m, ":root"));
const bubbleRoot = declarations(
  block(bubbleCss, /^\.bubble-root\s*\{/m, ".bubble-root", "--hue-violet")
);
const theme = declarations(block(bubbleCss, /^@theme inline\s*\{/m, "@theme inline"));

const HUES = ["violet", "green", "olive", "blue", "ochre"];
const TONES = ["ok", "warn", "risk", "info"];
const ACCENTS = ["avai", "nyaya", "kural", "guru", "kadai", "sangam", "yazh"];

test("neutral hue tokens exist in both scopes", () => {
  for (const hue of HUES) {
    assert.ok(rootTokens.has(`--hue-${hue}`), `:root missing --hue-${hue}`);
    assert.ok(bubbleRoot.has(`--hue-${hue}`), ".bubble-root missing --hue-${hue}");
  }
});

test("--hue-ochre uses the v1.0 value, not the stale --palai value", () => {
  assert.equal(rootTokens.get("--hue-ochre"), "#d6704f");
  assert.notEqual(rootTokens.get("--hue-ochre"), rootTokens.get("--palai"));
  assert.notEqual(rootTokens.get("--hue-ochre"), "var(--palai)");
  assert.notEqual(bubbleRoot.get("--hue-ochre"), "var(--palai)");
});

test("--palai stays untouched for legacy consumers", () => {
  assert.equal(rootTokens.get("--palai"), "#c25b3c");
});

test("bubble-root hues follow light-dark() so themes keep working", () => {
  for (const hue of HUES) {
    assert.match(bubbleRoot.get(`--hue-${hue}`), /^light-dark\(/, `.bubble-root --hue-${hue}`);
  }
});

test("tone tokens point at the neutral hues", () => {
  for (const scope of [rootTokens, bubbleRoot]) {
    assert.equal(scope.get("--tone-ok"), "var(--hue-green)");
    assert.equal(scope.get("--tone-warn"), "var(--gold)");
    assert.equal(scope.get("--tone-risk"), "var(--hue-ochre)");
    assert.equal(scope.get("--tone-info"), "var(--hue-blue)");
  }
  for (const tone of TONES) {
    assert.ok(rootTokens.has(`--tone-${tone}`), `:root missing --tone-${tone}`);
    assert.ok(bubbleRoot.has(`--tone-${tone}`), `.bubble-root missing --tone-${tone}`);
  }
});

test("app accents point at the neutral hues", () => {
  for (const scope of [rootTokens, bubbleRoot]) {
    assert.equal(scope.get("--accent-avai"), "var(--hue-violet)");
    assert.equal(scope.get("--accent-nyaya"), "var(--hue-olive)");
    assert.equal(scope.get("--accent-kural"), "var(--hue-ochre)");
    assert.equal(scope.get("--accent-guru"), "var(--hue-green)");
    assert.equal(scope.get("--accent-kadai"), "var(--gold)");
    assert.equal(scope.get("--accent-sangam"), "var(--hue-blue)");
    assert.equal(scope.get("--accent-yazh"), "var(--hue-blue)");
  }
  for (const accent of ACCENTS) {
    assert.ok(rootTokens.has(`--accent-${accent}`), `:root missing --accent-${accent}`);
    assert.ok(bubbleRoot.has(`--accent-${accent}`), `.bubble-root missing --accent-${accent}`);
  }
});

test("Tailwind theme exposes the neutral names", () => {
  for (const hue of HUES) {
    assert.ok(theme.has(`--color-hue-${hue}`), `@theme missing --color-hue-${hue}`);
  }
  for (const tone of TONES) {
    assert.ok(theme.has(`--color-tone-${tone}`), `@theme missing --color-tone-${tone}`);
  }
  for (const accent of ACCENTS) {
    assert.ok(theme.has(`--color-accent-${accent}`), `@theme missing --color-accent-${accent}`);
  }
});

/* Console v3 tokens (yazhi_console_design_system.md): its own layer inside
   .console-root; :root and .bubble-root keep the site's own tokens. */

/** Whitespace-separated name/value pairs: a table, not an assertion each. */
function pairs(text) {
  const words = text.trim().split(/\s+/);
  const map = new Map();
  for (let i = 0; i < words.length; i += 2) map.set(words[i], words[i + 1]);
  return map;
}

const CONSOLE_COLORS = pairs(`
  --console-primary #4f46e5 --console-on-primary #ffffff --console-primary-container #eef2ff --console-on-primary-container #3323cc
  --console-secondary #7161d9 --console-on-secondary #ffffff --console-secondary-container #f4eeff --console-on-secondary-container #4430aa
  --console-tertiary #0d9488 --console-on-tertiary #1d1d1d --console-tertiary-container #e6f7f5 --console-on-tertiary-container #005049
  --console-blue #2563eb --console-on-blue #ffffff --console-blue-container #eef0ff --console-gold #c49a38
  --console-on-blue-container #003ea8 --console-on-gold #1e1600 --console-gold-container #ffefd4 --console-on-gold-container #5b4300
  --console-success #16a34a --console-on-success #272727 --console-success-container #dcfce7 --console-on-success-container #005320
  --console-warning #f59e0b --console-on-warning #1e1600 --console-warning-container #ffefde --console-on-warning-container #653e00
  --console-error #dc2626 --console-on-error #ffffff --console-error-container #ffedea --console-surface #f7f8fc
  --console-on-error-container #93000b --console-on-surface #202938 --console-card #ffffff --console-on-card #202938
  --console-subtle #f1f3f9 --console-on-subtle #4b5563 --console-banner #f4f2ff --console-on-banner #202938
  --console-on-surface-variant #6b7280 --console-outline #d1d5db --console-outline-variant #e5e7eb --console-banner-border #e2dfff
`);

const CONSOLE_GEOMETRY = pairs(`
  --console-max-w 90rem --console-rail 16rem --console-rail-collapsed 4.5rem --console-header 4rem
  --console-page-pad 2rem --console-page-pad-sm 1.25rem --console-gap-xs 0.25rem --console-gap-sm 0.5rem
  --console-gap-md 1rem --console-gap-lg 1.5rem --console-gap-xl 2rem --console-section 2rem
  --console-tap 2.75rem --console-radius-sm 0.375rem --console-radius 0.5rem --console-radius-md 0.75rem
  --console-radius-lg 1rem --console-radius-xl 1.25rem
`);

const consoleTokenBlock = block(tokensCss, /^\.console-root\s*\{/m, "console tokens", "--console-primary");
const consoleTokens = declarations(consoleTokenBlock);
const consoleBase = block(bubbleCss, /^\.console-root\s*\{/m, ".console-root base rule");
const consoleTamil = block(bubbleCss, /^\.console-root \[lang="ta"\]\s*\{/m, "console Tamil rule");

/** Comments state the rules ("no glass", "never tracked"): strip them. */
const declarationsOnly = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");

/** The Tailwind name a console token must be reachable through (motion,
 *  easing and lift carry no namespace, so they return null). */
function tailwindName(name) {
  const rest = name.slice("--console-".length);
  if (CONSOLE_COLORS.has(name)) return `--color-console-${rest}`;
  if (rest === "max-w") return "--container-console";
  if (/^page-pad(-sm)?$/.test(rest)) return `--spacing-console-page${rest.slice(8)}`;
  if (rest.startsWith("gap-")) return `--spacing-console-${rest.slice(4)}`;
  if (/^(rail|rail-collapsed|header|section|tap)$/.test(rest)) return `--spacing-console-${rest}`;
  if (rest === "radius") return "--radius-console";
  if (rest.startsWith("radius-")) return `--radius-console-${rest.slice(7)}`;
  if (rest.startsWith("text-")) return `--text-console-${rest.slice(5)}`;
  if (rest.startsWith("leading-")) return `--leading-console-${rest.slice(8)}`;
  if (rest.startsWith("font-")) return `--font-console-${rest.slice(5)}`;
  return null;
}

test("the console palette matches the v3 design system", () => {
  for (const [name, value] of CONSOLE_COLORS) {
    assert.equal(consoleTokens.get(name), value, `.console-root ${name}`);
    assert.match(value, /^#[0-9a-f]{6}$/, `${name} must be a lowercase 6-digit hex`);
  }
});

test("console geometry follows the spec in rem, with a 44px target", () => {
  for (const [name, value] of CONSOLE_GEOMETRY) {
    assert.equal(consoleTokens.get(name), value, `.console-root ${name}`);
    assert.doesNotMatch(value, /\d+px/, `${name} must be in rem, not px`);
  }
  for (const [name, value] of pairs(`
    --console-radius-full 9999px --console-text-body-md 0.875rem --console-leading-tamil 1.75`)) {
    assert.equal(consoleTokens.get(name), value, `.console-root ${name}`);
  }
});

test("console tokens are scoped to .console-root, not :root or .bubble-root", () => {
  const leaks = [
    ...[...rootTokens.keys()].filter((name) => name.startsWith("--console-")),
    ...[...bubbleRoot.keys()].filter((name) => name.startsWith("--console-")),
  ];
  assert.deepEqual(leaks, [], "console tokens must not escape .console-root");
  assert.equal(rootTokens.get("--max-w"), "72rem");
  assert.equal(rootTokens.get("--radius-card"), "1rem");
  assert.equal(rootTokens.get("--hue-violet"), "#8b7ae0");
});

test("every console token has a Tailwind name", () => {
  const missing = [];
  for (const name of consoleTokens.keys()) {
    if (/^--console-(motion|ease|lift)-/.test(name)) continue;
    const expected = tailwindName(name);
    if (expected === null) missing.push(`${name} has no Tailwind namespace`);
    else if (!theme.has(expected)) missing.push(`${name} -> ${expected}`);
  }
  assert.deepEqual(missing, []);
});

test("console names never shadow Tailwind's own theme keys", () => {
  const bare = ["--radius-sm", "--radius-md", "--radius-lg", "--radius-xl",
    "--spacing-sm", "--spacing-md", "--spacing-lg", "--text-sm", "--color-primary"];
  for (const name of bare) assert.equal(theme.has(name), false, `@theme must not redefine ${name}`);
});

test("the console carries no glass, Stitch scaffolding or demo data", () => {
  const text = declarationsOnly(`${consoleTokenBlock}\n${consoleBase}\n${consoleTamil}`);
  const banned = [
    /backdrop-filter/i, /blur\(/i, /glass/i, /liquid-/i,
    /yz-droplet/i, /data-thinai/i, /ambient-glow/i, /!important/,
  ];
  for (const pattern of banned) {
    assert.doesNotMatch(text, pattern, `console CSS must not contain ${pattern}`);
  }
});

test("Tamil inside the console keeps native leading and no tracking", () => {
  assert.match(consoleTamil, /line-height:\s*var\(--console-leading-tamil\);/);
  const tracking = [...consoleTamil.matchAll(/letter-spacing:\s*([^;]+);/g)].map((m) => m[1].trim());
  assert.deepEqual(tracking, ["normal"], "Tamil must be letter-spaced normally, never tracked");
  assert.match(consoleBase, /font-family:\s*var\(--console-font-sans\);/);
  assert.match(consoleBase, /color-scheme:\s*light;/, "light is the console default");
});

test("reduced motion zeroes the console durations", () => {
  const reduced = declarations(block(
    bubbleCss,
    /^@media \(prefers-reduced-motion: reduce\) \{/m,
    "console reduced-motion block",
    "--console-motion-breathe"
  ));
  for (const name of ["--console-motion-state", "--console-motion-enter",
    "--console-motion-exit", "--console-motion-breathe"]) {
    assert.equal(reduced.get(name), "0ms", `${name} under reduced motion`);
  }
});

test("a console token and its Tailwind name cannot form a cycle", () => {
  const refs = (value) => [...value.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]);
  const cycles = [];
  for (const [name, value] of consoleTokens) {
    for (const ref of refs(value)) {
      if (refs(theme.get(ref) ?? "").includes(name)) cycles.push(`${name} -> ${ref}`);
    }
  }
  assert.deepEqual(cycles, [], "a token must not reference a name that maps back to it");
});

const consoleDarkBlock = block(
  tokensCss, /^\.console-root\[data-theme="dark"\]\s*\{/m, "console dark palette"
);
const consoleDark = declarations(consoleDarkBlock);

test("the dark palette mirrors every light colour token", () => {
  const lightColours = [...consoleTokens.entries()]
    .filter(([, value]) => /^#[0-9a-f]{6}$/.test(value))
    .map(([name]) => name);
  assert.equal(lightColours.length, 44, "44 colour tokens in the light palette");
  assert.deepEqual(
    [...consoleDark.keys()].filter((name) => !lightColours.includes(name)),
    [],
    "the dark block defines no token the light palette lacks"
  );
  for (const name of lightColours) {
    assert.match(consoleDark.get(name) ?? "", /^#[0-9a-f]{6}$/, `dark ${name} must be a lowercase hex`);
  }
  assert.match(consoleDarkBlock, /color-scheme:\s*dark;/, "dark sets its own colour scheme");
  assert.doesNotMatch(consoleDarkBlock, /blur|gradient|glass/i, "dark stays flat: no glass, no gradient");
  assert.equal(rootTokens.has("--console-primary"), false, "the dark palette never reaches :root");
});
