/** The overview hero and the Yazhi Services cards.

    Both are places where marketing-shaped copy can quietly smuggle in a number
    nobody serves or a link nobody owns. The guards below hold the line the rest
    of the console follows: no port, no rupee figure, no request count, no Tamil
    literal, no invented destination — and the four accents come from the console's
    own identity tokens rather than a raw hex or a site accent. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const overview = code(read("src/components/console/ConsoleOverview.tsx"));
const services = code(read("src/lib/console/services.ts"));

/** Every console route, so a card's destination can be checked. */
const routes = (function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : entry.name === "page.tsx" ? [join(dir, entry.name)] : []
  );
})(join(root, "src/app/console"));
const resolves = (href) => routes.some((page) =>
  page.replace(join(root, "src/app/console"), "").replace(/\/page\.tsx$/, "")
    .split("/").filter((seg) => seg && !seg.startsWith("(")).join("/") === href.replace(/^\/console\/?/, "")
);

test("the hero claims nothing the console cannot serve", () => {
  for (const banned of ["50051", "gRPC", "₹", "local gateway", "Aarav"]) {
    assert.equal(overview.includes(banned), false, `the hero must not claim ${banned}`);
  }
  assert.doesNotMatch(overview, /\brequests\b/i, "no request metric");
  assert.doesNotMatch(overview, /value=\{"?\d/, "no literal figure");
  const tamil = /[\u0B80-\u0BFF]/;
  assert.doesNotMatch(overview, tamil, "no Tamil greeting");
  assert.doesNotMatch(services, tamil, "no Tamil service name");
});

test("both hero calls to action resolve to real pages", () => {
  const hero = overview.slice(overview.indexOf("const header = ("), overview.indexOf("if (!operator)"));
  const hrefs = [...hero.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(hrefs, ["/console/corpus", "/console/health"], "corpus and health, in that order");
  for (const href of hrefs) assert.ok(resolves(href), `${href} must have a page.tsx`);
  for (const match of hero.matchAll(/<Link [^>]*className=\{`([^`]+)`\}/g)) {
    assert.match(match[1], /min-h-console-tap/, "44px target");
    assert.match(match[1], /\$\{FOCUS\}/, "shared focus ring");
  }
});

test("the hero keeps the page's single, display-sized heading", () => {
  assert.equal((overview.match(/<h1\b/g) ?? []).length, 1, "one h1");
  assert.match(overview, /text-console-display-lg-sm font-bold text-console-on-surface sm:text-console-display-lg/, "display tokens, unchanged");
  assert.match(overview, /border-console-banner-border bg-console-banner/, "the welcome-banner surface from the spec");
});

test("four services, in the design's order, each with real copy", () => {
  const ids = [...services.matchAll(/^    id: "(\w+)"/gm)].map((match) => match[1]);
  assert.deepEqual(ids, ["avai", "guru", "nyaya", "yazh"], "Avai, Guru, Nyaya, Yazh");
  const descriptions = [...services.matchAll(/^    description: "([^"]+)"/gm)].map((match) => match[1]);
  assert.equal(descriptions.length, 4, "one description each");
  for (const description of descriptions) {
    assert.ok(description.length >= 40, `"${description}" is a real sentence`);
    assert.ok(description.trimEnd().endsWith("."), "a complete sentence, not a fragment");
  }
  const taglines = [...services.matchAll(/^    tagline: "([^"]+)"/gm)].map((match) => match[1]);
  assert.deepEqual(taglines, ["Reason & create", "Learn & discover", "Understand the law", "Language & expression"]);
});

test("every card points at a route that exists", () => {
  const hrefs = [...services.matchAll(/^    href: "([^"]+)"/gm)].map((match) => match[1]);
  assert.equal(hrefs.length, 4, "one link per card");
  for (const href of hrefs) {
    assert.ok(href.startsWith("/console/"), `${href} stays in the console`);
    assert.ok(resolves(href), `${href} must have a page.tsx`);
  }
});

test("the accents are console tokens, not raw colours or site accents", () => {
  for (const banned of ["#", "gradient", "--accent-", "--hue-"]) {
    assert.equal(services.includes(banned), false, `services.ts must not use ${banned}`);
  }
  for (const pair of [
    "bg-console-secondary-container text-console-on-secondary-container",
    "bg-console-tertiary-container text-console-on-tertiary-container",
    "bg-console-gold-container text-console-on-gold-container",
    "bg-console-blue-container text-console-on-blue-container",
  ]) {
    assert.ok(services.includes(pair), `missing the ${pair.split(" ")[0]} pair`);
  }
  assert.match(overview, /SERVICE_TONES\[service\.accent\]/, "the grid reads the tone map");
});

test("the cards stay flat, wrapped and word-first", () => {
  assert.doesNotMatch(overview, /backdrop-blur|\bshadow-(sm|md|lg|xl|2xl)\b/, "no glass, no shadow");
  assert.doesNotMatch(overview, /whitespace-nowrap/, "the grid wraps");
  assert.match(overview, /grid grid-cols-1 gap-console-md sm:grid-cols-2 lg:grid-cols-4/, "four-up at lg");
  assert.equal((overview.match(/tracking-/g) ?? []).length, 1, "still only the mono eyebrow is tracked");
  assert.match(overview, /<h3 className="truncate text-console-title-md font-bold/, "each card names itself with h3");
  assert.match(overview, /motion-reduce:transition-none/, "the hover transition respects reduced motion");
});
