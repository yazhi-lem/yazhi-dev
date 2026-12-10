/** The console's accessibility floor.

    Computed, not asserted by hand: the contrast pairs come out of
    `packages/bubble/styles/tokens.css` and are graded against WCAG AA here, so a
    token or a hover class that regresses fails this suite rather than a review.
    Around that sit the invariants a diff can quietly break — a control losing its
    44px minimum, a hint that is described but no longer exists, a transition
    without a reduced-motion escape, a wide table at 390px, a second `<h1>`.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const files = readdirSync(join(root, "src/components/console"))
  .filter((name) => name.endsWith(".tsx"))
  .map((name) => ({ name, source: code(read(`src/components/console/${name}`)) }));

/** The console tokens, straight from the sheet that owns them. */
const tokensCss = read("packages/bubble/styles/tokens.css");
/** One palette out of the sheet: the light block, or the dark override. */
const paletteAt = (from) => {
  const block = tokensCss.slice(from);
  return new Map(
    [...block.slice(0, block.indexOf("\n}")).matchAll(/(--console-[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})/g)]
      .map((match) => [match[1], match[2]])
  );
};
const tokens = paletteAt(tokensCss.indexOf(".console-root {"));
const darkTokens = paletteAt(tokensCss.indexOf(".console-root[data-theme=\"dark\"]"));

const luminance = (hex) => {
  const value = hex.replace("#", "");
  const channel = (offset) => {
    const part = parseInt(value.slice(offset, offset + 2), 16) / 255;
    return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
};
const ratio = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

test("every console text/surface pair clears AA in both palettes", () => {
  // `outline` is excluded: it only ever paints the aria-hidden breadcrumb slash.
  const pairs = [
    ["on-surface-variant", "card"], ["on-surface-variant", "surface"], ["on-subtle", "subtle"],
    ["on-surface", "card"], ["on-primary", "primary"], ["on-primary-container", "primary-container"],
    ["error", "card"], ["on-warning-container", "warning-container"], ["on-banner", "banner"],
    // the four service identities: violet, teal, gold, blue
    ["on-secondary-container", "secondary-container"], ["on-tertiary-container", "tertiary-container"],
    ["on-gold-container", "gold-container"], ["on-blue-container", "blue-container"],
  ];
  for (const [palette, sheet] of [["light", tokens], ["dark", darkTokens]]) {
    assert.ok(sheet.size >= 44, `${palette} palette must be present in tokens.css`);
    for (const [fg, bg] of pairs) {
      const a = sheet.get(`--console-${fg}`);
      const b = sheet.get(`--console-${bg}`);
      assert.ok(a && b, `${palette}: missing token --console-${fg} or --console-${bg}`);
      const measured = ratio(a, b);
      assert.ok(measured >= 4.5, `${palette}: ${fg} on ${bg} is ${measured.toFixed(2)}:1, below AA 4.5`);
    }
  }
  // The hover surface is the one that used to fail: 6b7280 on f1f3f9 is 4.36:1.
  assert.ok(ratio(tokens.get("--console-on-surface-variant"), tokens.get("--console-subtle")) < 4.5,
    "the guard is only meaningful while --console-subtle really is a failing pair");
});

test("no hover state falls back to the failing surface", () => {
  for (const { name, source } of files) {
    assert.doesNotMatch(source, /hover:bg-console-subtle/, `${name} must hover to --console-surface`);
    for (const line of source.split("\n")) {
      // A hovered container may put its text on children; only grade what it names itself.
      if (line.includes("hover:bg-console-surface") && line.includes("text-console-")) {
        assert.match(line, /text-console-(on-surface|on-surface-variant|on-subtle|on-primary-container|primary)/, `${name}: hovered text must be a passing pair`);
      }
    }
  }
});

test("every control keeps its 44px minimum", () => {
  for (const { name, source } of files) {
    const field = source.match(/const FIELD = `([^`]+)`/)?.[1] ?? "";
    for (const match of source.matchAll(/<(button|Link|a|input)\b/g)) {
      const window = source.slice(match.index, match.index + 420);
      const viaField = window.includes("className={FIELD}") && field.includes("min-h-console-tap");
      assert.ok(window.includes("min-h-console-tap") || viaField, `${name}: ${match[1]} under 44px near char ${match.index}`);
    }
  }
});

test("a described hint exists", () => {
  for (const { name, source } of files) {
    for (const match of source.matchAll(/aria-describedby="([^"]+)"/g)) {
      assert.match(source, new RegExp(`id="${match[1]}"`), `${name}: aria-describedby="${match[1]}" has no target`);
    }
  }
  assert.match(read("src/components/console/ConsoleLogin.tsx"), /aria-describedby="console-key-hint"/, "the key hint is described");
  assert.match(read("src/components/console/ConsoleElevation.tsx"), /aria-describedby="console-admin-hint"/, "the reason hint is described");
});

test("every transition has a reduced-motion escape", () => {
  for (const { name, source } of files) {
    for (const line of source.split("\n")) {
      if (!/\btransition-(colors|transform|opacity|all)\b/.test(line)) continue;
      assert.match(line, /motion-reduce:transition-none/, `${name}: transition without motion-reduce`);
    }
  }
});

test("390px: no table, no nowrap, no fixed width, no horizontal scroller", () => {
  for (const { name, source } of files) {
    assert.doesNotMatch(source, /<table/, `${name}: no table`);
    assert.doesNotMatch(source, /whitespace-nowrap/, `${name}: nowrap breaks the wrap`);
    assert.doesNotMatch(source, /\bw-\[|\bmin-w-\[|overflow-x-(auto|scroll)/, `${name}: no fixed width or x-scroller`);
  }
});

test("one h1 per page, and the ring is shared", () => {
  const pages = ["ConsoleOverview.tsx", "ConsoleHealth.tsx", "ConsoleAudit.tsx", "ConsoleCorpus.tsx", "ConsoleRecord.tsx", "ConsoleLogin.tsx", "ConsoleSignedOut.tsx"];
  for (const page of pages) {
    const source = files.find((entry) => entry.name === page).source;
    assert.equal((source.match(/<h1\b/g) ?? []).length, 1, `${page} must render exactly one h1`);
  }
  for (const { name, source } of files) {
    for (const match of source.matchAll(/<(button|Link|a)\b/g)) {
      const window = source.slice(match.index, match.index + 420);
      assert.match(window, /\$\{FOCUS\}|focus-visible:outline-console-primary/, `${name}: ${match[1]} without the shared ring`);
    }
  }
});
