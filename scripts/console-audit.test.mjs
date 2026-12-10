/** `/console/audit`, as the browser sees it.

    The audit half comes from the elevated `/api/console/overview` read: audit
    totals and recent events, quality findings, pipeline failures by stage and
    cause. This guards the line the page must not cross — no paging, filters or
    export that nothing backs, no `<table>` at 390px, no upstream field that
    names an item, a reason, a source or a digest, and the event id used as a
    React key only. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const auditPage = code(read("src/components/console/ConsoleAudit.tsx"));
const reads = code(read("src/lib/console/reads.tsx"));
const nav = code(read("src/lib/console/nav.ts"));
const page = code(read("src/app/console/(shell)/audit/page.tsx"));
const ui = code(read("src/components/console/console-ui.tsx"));

test("the rail item is live because the page exists", () => {
  assert.match(nav, /id: "audit"[^}]*ready: true/, "audit is ready in the nav model");
  assert.ok(existsSync(join(root, "src/app/console/(shell)/audit/page.tsx")), "and the page is there");
  assert.match(page, /<ConsoleSignedOut>[\s\S]{0,80}<ConsoleAudit \/>/, "behind the session gate");
  assert.doesNotMatch(page, /useConsoleReads|fetch\(/, "the page reads nothing itself");
});

test("nothing unbacked is drawn: no paging, filters, export or table", () => {
  assert.doesNotMatch(read("src/components/console/ConsoleAudit.tsx"), /Export|Previous|Next|CSV|Showing \d|Search events/, "no unbacked controls, not even in prose");
  assert.doesNotMatch(auditPage, /<table/, "390px-safe: no table");
  assert.doesNotMatch(auditPage, /type="search"|<select/, "no filter inputs");
  assert.match(auditPage, /Paging and filters are not available yet/, "and the absence is stated");
});

test("no upstream field that names an item, reason, source or digest is mapped", () => {
  for (const source of [reads, auditPage]) {
    assert.doesNotMatch(source, /recentFailures|itemId|\.reason|\.source|hash/, "omitted upstream fields");
  }
  assert.match(reads, /list\(audit\.recent\)\.map/, "recent events mapped field by field");
});

test("the event id is a React key, never printed", () => {
  assert.match(auditPage, /key=\{event\.id\}/, "used as the key");
  assert.equal((auditPage.match(/event\.id/g) ?? []).length, 1, "and nowhere else");
  assert.match(auditPage, /event\.eventType/, "the readable fields are shown instead");
});

test("elevation is needed here, and the way to it is stated once", () => {
  assert.match(auditPage, /COPY\.needsElevation/, "the page says why the read is empty");
  assert.match(auditPage, /import \{[^}]*StatePanel[^}]*\} from "@\/components\/console\/console-ui"/, "shared refusals");
  assert.match(ui, /not_elevated:/, "including not_elevated on pages that need it");
  assert.match(auditPage, /<StatePanel state=\{insight\} onRetry=\{reload\} \/>/, "401/403/503/502 all go through it");
});

test("the tallies and findings come from the wire", () => {
  assert.match(reads, /findings: findings\(domain\.findings\)/, "findings mapped");
  assert.match(reads, /byDomain: tally\(audit\.byDomain\)/, "domain tally mapped");
  assert.match(reads, /byEventType: tally\(audit\.byEventType\)/, "event tally mapped");
  assert.match(reads, /failuresByStage/, "pipeline stages mapped");
  assert.match(reads, /failuresByCause/, "pipeline causes mapped");
  assert.match(auditPage, /domain\.findings\.map/, "and rendered");
  assert.match(auditPage, /pipeline\.byStage\.map/, "stages rendered");
});

test("every control is 44px with the console focus ring", () => {
  const buttons = [...auditPage.matchAll(/<button/g)].map((match) => auditPage.slice(match.index, match.index + 400));
  assert.ok(buttons.length >= 2, "refresh and the elevation retry");
  for (const tag of buttons) assert.match(tag, /min-h-console-tap/, "every control is 44px");
  assert.match(auditPage, /\$\{FOCUS\}/, "the shared focus ring");
  assert.equal((auditPage.match(/tracking-/g) ?? []).length, 1, "only the Latin mono eyebrow is tracked");
});
