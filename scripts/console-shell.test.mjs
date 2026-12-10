/** Console shell contract.

    Guards the one thing a rail can get quietly wrong: linking somewhere that
    does not exist. An item may only carry `ready: true` once its route has a
    `page.tsx`, and every item's icon must exist in `ConsoleIcon` — the
    `Record<ConsoleNavIcon, …>` makes a missing one a type error, this makes a
    wrong key a test failure. Reads the sources as text where a build step
    would otherwise be needed.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CONSOLE_FOOTER_NAV, CONSOLE_NAV, CONSOLE_NAV_ITEMS } from "../src/lib/console/nav.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const iconSource = readFileSync(join(root, "src/components/console/ConsoleIcon.tsx"), "utf8");

/** Every `page.tsx` under the console route, with groups like `(shell)` removed
 *  so a route group moving the shell cannot silently break this check. */
const CONSOLE_PAGES = (function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? walk(join(dir, entry.name))
      : entry.name === "page.tsx" ? [join(dir, entry.name)] : []
  );
})(join(root, "src/app/console"));

function pageFile(href) {
  const slug = href.replace(/^\/console\/?/, "").replace(/\/$/, "");
  return CONSOLE_PAGES.find((page) => {
    const route = page.slice(join(root, "src/app/console").length).replace(/\/page\.tsx$/, "")
      .split("/").filter((seg) => seg && !seg.startsWith("(")).join("/");
    return route === slug;
  });
}

test("a ready rail item always has a page", () => {
  const dead = CONSOLE_NAV_ITEMS.filter((item) => item.ready && !pageFile(item.href));
  assert.deepEqual(dead.map((item) => item.href), [], "ready items must resolve to a page.tsx");
});

test("no rail item leaves the console or repeats an id", () => {
  for (const item of CONSOLE_NAV_ITEMS) {
    assert.match(item.href, /^\/console(\/|$)/, `${item.id} must stay under /console`);
  }
  const ids = CONSOLE_NAV_ITEMS.map((item) => item.id);
  const hrefs = CONSOLE_NAV_ITEMS.map((item) => item.href);
  assert.equal(new Set(ids).size, ids.length, "item ids must be unique");
  assert.equal(new Set(hrefs).size, hrefs.length, "item hrefs must be unique");
});

test("every rail item draws an icon that exists", () => {
  const missing = CONSOLE_NAV_ITEMS.filter(
    (item) => !new RegExp(`^\\s{2}${item.icon}: <`, "m").test(iconSource)
  );
  assert.deepEqual(missing.map((item) => `${item.id}:${item.icon}`), []);
});

test("labels are sentence case and eyebrows are uppercase", () => {
  for (const section of CONSOLE_NAV) {
    assert.equal(section.eyebrow, section.eyebrow.toUpperCase(), `${section.id} eyebrow`);
  }
  for (const item of CONSOLE_NAV_ITEMS) {
    const words = item.label.split(" ");
    assert.match(item.label[0], /[A-Z]/, `${item.id} starts with a capital`);
    // Sentence case: the first word may be an acronym ("API keys"); nothing
    // after it may be capitalised. A proper noun here needs a review decision.
    assert.deepEqual(words.slice(1).filter((w) => /[A-Z]/.test(w)), [], `${item.id} is not Title Case`);
  }
  assert.equal(CONSOLE_FOOTER_NAV.length, 2, "footer keeps two links");
});

/* --- M1-S2b: the drawer, the header and the signed-out states ------------- */

const read = (path) => readFileSync(join(root, path), "utf8");
/** Comments name the things this file refuses to ship ("no ₹", "no search");
 *  only code may be scanned for them. */
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const drawer = code(read("src/components/console/ConsoleMobileNav.tsx"));
const signedOut = code(read("src/components/console/ConsoleSignedOut.tsx"));
const consoleSources = [
  "ConsoleShell", "ConsoleRail", "ConsoleHeader", "ConsoleMobileNav", "ConsoleSignedOut",
  "ConsoleLogin",
].map((name) => code(read(`src/components/console/${name}.tsx`)))
  .concat(code(read("src/app/console/(shell)/page.tsx")));

test("the shell stays a server component", () => {
  const shell = code(read("src/components/console/ConsoleShell.tsx"));
  assert.doesNotMatch(shell, /^"use client"/m, "ConsoleShell must not become client");
  assert.doesNotMatch(shell, /useState|useEffect|useCircleSession/, "drawer state belongs to ConsoleMobileNav");
});

test("the drawer is a labelled modal with a working trigger", () => {
  const attrs = ["aria-expanded={open}", 'aria-controls={open ? "console-drawer" : undefined}',
    'role="dialog"', 'aria-modal="true"', 'aria-label="Console navigation"'];
  for (const attr of attrs) {
    assert.ok(drawer.includes(attr), `drawer is missing ${attr}`);
  }
  assert.match(drawer, /event\.key === "Escape"/, "Escape must close the drawer");
  assert.match(drawer, /event\.key !== "Tab"/, "the drawer must trap Tab");
  assert.match(drawer, /style\.overflow = "hidden"/, "the drawer must lock body scroll");
  assert.match(drawer, /trigger\.current\?\.focus\(\)/, "focus must return to the trigger");
  assert.match(drawer, /motion-reduce:transition-none/, "the drawer must respect reduced motion");
});

test("the session is read once and never refetched by a component", () => {
  for (const source of consoleSources) {
    assert.doesNotMatch(source, /\bfetch\(/, "only useCircle() may call /api/circle/session");
  }
});

test("the signed-out refusals are distinct", () => {
  const states = ["Checking your session", "This deployment has no API connected", "You are signed out", "Session unavailable"];
  for (const copy of states) assert.ok(signedOut.includes(copy), `missing the "${copy}" state`);
  assert.match(signedOut, /state\.configured/, "the unconfigured deployment must not read as signed out");
  assert.doesNotMatch(signedOut, /<form|signIn\(|onboarding/, "no inline sign-in form and no onboarding link yet");
});

test("no sample identity, and no deferred control, ships in the console", () => {
  const all = consoleSources.join("\n");
  const banned = ["Aarav", "Meera", "Rohan", "example.com", "₹", "50051", "Search", "⌘K", "தமிழ்", "Ask Yazhi"];
  for (const leak of banned) assert.equal(all.includes(leak), false, `console sources must not contain ${leak}`);
});
