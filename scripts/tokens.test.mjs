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

const CONSOLE = {
  "--console-max-w": "90rem",
  "--console-rail": "16.25rem",
  "--console-rail-collapsed": "4.5rem",
  "--console-header": "4rem",
  "--console-gap": "1.5rem",
  "--console-gap-sm": "1rem",
  "--console-pad": "1.5rem",
  "--console-pad-sm": "1rem",
  "--console-tap": "2.75rem",
};

test("console layout tokens exist with the shell dimensions", () => {
  for (const [name, value] of Object.entries(CONSOLE)) {
    assert.equal(rootTokens.get(name), value, `:root ${name}`);
  }
});

test("console radii map to Bubble radii, never Tailwind's --radius-*", () => {
  assert.equal(rootTokens.get("--bubble-radius-sm"), "0.75rem");
  assert.equal(rootTokens.get("--bubble-radius-md"), "1.25rem");
  assert.equal(rootTokens.get("--bubble-radius-lg"), "1.75rem");
  assert.equal(rootTokens.get("--console-radius-panel"), "var(--bubble-radius-lg)");
  assert.equal(rootTokens.get("--console-radius-card"), "var(--radius-card)");
  assert.equal(rootTokens.get("--console-radius-cell"), "var(--bubble-radius-sm)");
});

test("console tokens carry no colour or glass effect", () => {
  const names = [
    ...Object.keys(CONSOLE),
    "--bubble-radius-sm", "--bubble-radius-md", "--bubble-radius-lg",
    "--console-radius-panel", "--console-radius-card", "--console-radius-cell",
  ];
  for (const name of names) {
    const value = rootTokens.get(name) ?? "";
    assert.doesNotMatch(value, /#[0-9a-fA-F]{3,8}/, `${name} must not carry a hex colour`);
    assert.doesNotMatch(value, /blur|shadow|gradient/i, `${name} must not carry a glass effect`);
  }
});

test("Tailwind exposes the console layout names", () => {
  const names = [
    "--container-console",
    "--spacing-console-rail", "--spacing-console-rail-collapsed",
    "--spacing-console-header", "--spacing-console-gap", "--spacing-console-gap-sm",
    "--spacing-console-pad", "--spacing-console-pad-sm", "--spacing-console-tap",
    "--radius-console-panel", "--radius-console-card", "--radius-console-cell",
  ];
  for (const name of names) assert.ok(theme.has(name), `@theme missing ${name}`);
});

test("existing site tokens are untouched", () => {
  assert.equal(rootTokens.get("--max-w"), "72rem");
  assert.equal(rootTokens.get("--radius-card"), "1rem");
  assert.equal(rootTokens.has("--radius-sm"), false, "do not override Tailwind --radius-sm");
  assert.equal(rootTokens.has("--radius-lg"), false, "do not override Tailwind --radius-lg");
});
