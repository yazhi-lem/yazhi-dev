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
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CONSOLE_FOOTER_NAV, CONSOLE_NAV, CONSOLE_NAV_ITEMS } from "../src/lib/console/nav.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const iconSource = readFileSync(join(root, "src/components/console/ConsoleIcon.tsx"), "utf8");

/** `/console` → src/app/console/page.tsx, `/console/keys` → …/keys/page.tsx */
function pageFile(href) {
  return join(root, "src/app", href.replace(/^\//, ""), "page.tsx");
}

test("a ready rail item always has a page", () => {
  const dead = CONSOLE_NAV_ITEMS.filter((item) => item.ready && !existsSync(pageFile(item.href)));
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
