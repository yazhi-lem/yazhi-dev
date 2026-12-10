/** The console's Stitch-alignment guards.

    M3-S3 moved the console's visual hierarchy towards the reference screens:
    bigger figures in a four-up grid, stronger card headers with real "→" routes,
    tinted status pills that always keep the word, and display-size page titles.
    Each of those is easy to soften in a later diff, so they are pinned here — and
    the pin that matters most is the last one: the token sheet did not move. */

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
const ui = files.find((entry) => entry.name === "console-ui.tsx").source;
const pages = files.filter((entry) => ["ConsoleOverview.tsx", "ConsoleHealth.tsx", "ConsoleAudit.tsx", "ConsoleCorpus.tsx", "ConsoleRecord.tsx", "ConsoleLogin.tsx"].includes(entry.name));

/** Every console route, so a card action can be checked against a real page. */
const routes = (function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : entry.name === "page.tsx" ? [join(dir, entry.name)] : []
  );
})(join(root, "src/app/console"));

test("figures are dashboard-scale and the metric grids are four-up", () => {
  assert.match(ui, /text-console-headline-md font-bold tabular-nums/, "figure value is 22px bold tabular");
  assert.match(ui, /export function Figure\(\{ label, value, hint \}/, "with an optional unit hint");
  for (const page of pages) {
    if (page.name === "ConsoleRecord.tsx") continue;
    const grids = page.source.match(/grid grid-cols-1 gap-console-md sm:grid-cols-2 lg:grid-cols-4/g) ?? [];
    if (!/ConsoleLogin/.test(page.name)) assert.ok(grids.length >= 1, `${page.name} has a four-up grid`);
  }
});

test("card headers are Stitch-scale and can carry a real action", () => {
  assert.match(ui, /text-console-title-lg font-bold text-console-on-surface/, "card title is 18px bold");
  assert.match(ui, /action\?: \{ label: string; href: string \}/, "cards accept an action");
  assert.match(ui, /\{action\.label\} →/, "the action reads as a forward link");
  assert.match(ui, /min-h-console-tap rounded-console text-console-label-lg/, "and is a 44px target");
  // A card action may only point at a console route that exists.
  for (const page of pages) {
    for (const match of page.source.matchAll(/action=\{\{ label: [^,]+, href: "([^"]+)" \}\}/g)) {
      const href = match[1];
      assert.ok(href.startsWith("/console"), `${page.name}: ${href} must stay in the console`);
      const slug = href.replace(/^\/console\/?/, "");
      const found = routes.some((page_) => page_.replace(join(root, "src/app/console"), "").replace(/\/page\.tsx$/, "")
        .split("/").filter((seg) => seg && !seg.startsWith("(")).join("/") === slug);
      assert.ok(found, `${page.name}: ${href} has no page.tsx`);
    }
  }
});

test("a status badge always carries its word, never colour alone", () => {
  assert.match(ui, /export type BadgeTone = "ok" \| "warn" \| "risk" \| "info" \| "neutral"/, "five tones");
  assert.match(ui, /ok: "bg-console-success-container text-console-on-success-container"/, "ok pair");
  assert.match(ui, /warn: "bg-console-warning-container text-console-on-warning-container"/, "warn pair");
  assert.match(ui, /risk: "bg-console-error-container text-console-on-error-container"/, "risk pair");
  assert.match(ui, /info: "bg-console-blue-container text-console-on-blue-container"/, "info pair");
  assert.match(ui, /neutral: "bg-console-subtle text-console-on-subtle"/, "neutral pair");
  assert.match(ui, /export function Badge\(\{ tone, children \}[\s\S]{0,400}\{children\}/, "the label is rendered");
  assert.equal((ui.match(/^\s{2}(ok|warn|risk|info|neutral): "bg-console-/gm) ?? []).length, 5, "exactly five tone pairs");
  assert.doesNotMatch(ui, /bg-(red|green|blue|yellow|gray|slate|zinc)-\d|text-white/, "no raw palette escapes the tokens");
  for (const page of pages) {
    for (const match of page.source.matchAll(/<Badge[^>]*>([\s\S]*?)<\/Badge>/g)) {
      assert.ok(match[1].replace(/[^A-Za-z0-9]/g, "").length > 0, `${page.name}: a badge with no word`);
    }
  }
  assert.match(ui, /export const badgeTone = \(value: string\): BadgeTone/, "one mapper");
  assert.match(ui, /return "neutral";/, "unknown statuses stay neutral and visible");
});

test("the sign-in screen is a centred card with the brand lockup", () => {
  const login = files.find((entry) => entry.name === "ConsoleLogin.tsx").source;
  assert.match(login, /mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center/, "a centred max-w-md column");
  assert.match(login, /<Card>/, "the form sits on a card surface");
  assert.match(login, /<LogoMark size=\{22\} tone="currentColor"/, "with the brand mark");
  assert.match(login, /min-h-console-tap rounded-console-full px-console-md/, "the mode switch is a pill");
  assert.match(login, /rounded-console-full bg-console-primary px-console-md/, "and so is the submit");
  assert.equal((login.match(/id="console-key"|id="console-email"|id="console-password"/g) ?? []).length, 3, "three labelled fields");
});

test("no live region was added by a badge", () => {
  const statuses = files.reduce((total, entry) => total + (entry.source.match(/role="status"/g) ?? []).length, 0);
  assert.equal(statuses, 2, "still only the sign-out notice and the elevation state");
  for (const { name, source } of files) assert.doesNotMatch(source, /aria-live/, `${name} adds no live region`);
});

test("page titles use the display tokens", () => {
  for (const page of pages) {
    if (page.name === "ConsoleLogin.tsx" || page.name === "ConsoleRecord.tsx") {
      assert.match(page.source, /text-console-display-lg-sm font-bold/, `${page.name} leads with a display title`);
      continue;
    }
    assert.match(page.source, /text-console-display-lg-sm font-bold text-console-on-surface sm:text-console-display-lg/, `${page.name} scales up at sm`);
  }
});

test("no motion without a reduced-motion escape", () => {
  for (const { name, source } of files) {
    for (const line of source.split("\n")) {
      if (!/\btransition-(colors|transform|opacity|all)\b/.test(line)) continue;
      assert.match(line, /motion-reduce:transition-none/, `${name}: transition without motion-reduce`);
    }
  }
});

test("the glass-free, shadow-free decision still holds", () => {
  for (const { name, source } of files) {
    assert.doesNotMatch(source, /backdrop-blur|backdrop-filter|\bshadow-(sm|md|lg|xl|2xl)\b/, `${name} stays flat`);
    assert.doesNotMatch(source, /<table/, `${name} stays table-free`);
  }
});

test("no figure is a literal and no token moved", () => {
  for (const page of pages) {
    for (const match of page.source.matchAll(/<Figure[^>]*value="([^"]*)"/g)) {
      assert.doesNotMatch(match[1], /\d/, `${page.name}: figure value "${match[1]}" is a literal`);
    }
  }
  const sheet = read("packages/bubble/styles/tokens.css");
  for (const [name, value] of [
    ["--console-max-w", "90rem"],
    ["--console-text-display-lg", "2.25rem"],
    ["--console-text-display-lg-sm", "1.75rem"],
    ["--console-text-headline-md", "1.375rem"],
    ["--console-text-title-lg", "1rem"],
  ]) {
    assert.match(sheet, new RegExp(`${name}: ${value.replace(".", "\\.")};`), `${name} must stay ${value}`);
  }
});
