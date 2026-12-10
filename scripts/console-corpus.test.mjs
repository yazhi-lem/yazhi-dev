/** `/console/corpus`, as the browser sees it: the domain list from the elevated
    overview read, the summary from `/api/console/domains/[domain]`, the rows
    from `/api/console/corpus` with a bounded page and an opaque token. This
    guards what must not cross the line — a digest, a source link, a metadata
    map, a parent id, a client-side slice, a table, an invented domain. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const list = code(read("src/components/console/ConsoleCorpus.tsx"));
const hook = code(read("src/lib/console/corpus.tsx"));
const nav = code(read("src/lib/console/nav.ts"));
const page = code(read("src/app/console/(shell)/corpus/page.tsx"));

test("the rail item is live because the page exists", () => {
  assert.match(nav, /id: "corpus"[^}]*ready: true/, "corpus is ready in the nav model");
  assert.match(nav, /id: "corpus"[^}]*icon: "draft"/, "with its own glyph");
  assert.ok(existsSync(join(root, "src/app/console/(shell)/corpus/page.tsx")), "and the page is there");
  assert.match(page, /<ConsoleSignedOut>[\s\S]{0,80}<ConsoleCorpus \/>/, "behind the session gate");
  assert.doesNotMatch(page, /useCorpus|fetch\(/, "the page reads nothing itself");
});

test("no digest, source link, metadata map or parent id is carried", () => {
  for (const source of [list, hook]) {
    assert.doesNotMatch(source, /sha256|sourceUrl|attributes|parentId/, "omitted from the views");
    assert.doesNotMatch(source, /admin_token|Bearer|yz_console_key|yz_console_admin/, "no secret name");
  }
  assert.match(hook, /provenance: status\(record\.provenance\)/, "provenance is a derived status");
});

test("the preview is the server's, never a client slice", () => {
  assert.match(list, /\{row\.preview\}/, "rendered as served");
  assert.doesNotMatch(list, /\.text\.(slice|substring|substr)/, "no code-unit slicing");
  assert.doesNotMatch(hook, /\.text\b/, "the full text is not even mapped");
  assert.match(list, /lang=\{row\.language === "ta" \? "ta" : undefined\}/, "Tamil rows carry their language");
});

test("pagination is bounded and token-driven", () => {
  assert.equal((hook.match(/PAGE_SIZE/g) ?? []).length, 2, "one constant, one use");
  const size = Number((hook.match(/const PAGE_SIZE = (\d+);/) ?? [])[1]);
  assert.ok(Number.isInteger(size) && size >= 1 && size <= 500, `page size ${size} is inside the server's 1–500`);
  assert.match(list, /page\.data\.nextToken \? \(/, "Next only when the server sends a token");
  assert.match(list, /onClick=\{\(\) => next\(page\.data\.nextToken\)\}/, "and it follows that token");
  assert.match(list, /onClick=\{first\}/, "with a way back to the first page");
});

test("no table, and the list is stacked blocks", () => {
  assert.doesNotMatch(list, /<table/, "390px-safe: no table");
  assert.match(list, /<ul className="flex flex-col">/, "a list, not a grid");
  assert.match(list, /line-clamp-2/, "previews clamp rather than scroll");
});

test("domains and figures come from the read, not from literals", () => {
  assert.doesNotMatch(list, /"legal"|"education"|"language"/, "no hardcoded domain");
  assert.match(list, /insight\.data\.quality\.domains/, "the picker reads the quality view");
  assert.match(list, /value=\{DECIMAL\.format\(summary\.data\.score\)\}/, "figures formatted from data");
  assert.match(list, /aria-pressed=\{item\.id === domain\}/, "the picker is a pressed-button group");
});

test("elevation is stated once, and every control is 44px", () => {
  assert.match(list, /COPY\.needsElevation/, "the page says why there is no data");
  assert.match(list, /<StatePanel state=\{insight\} onRetry=\{reload\} \/>/, "shared refusals for insight");
  assert.match(list, /<StatePanel state=\{summary\} onRetry=\{reload\} \/>/, "and for the summary");
  assert.match(list, /<StatePanel state=\{page\} onRetry=\{reload\} \/>/, "and for the page");
  const buttons = [...list.matchAll(/<button/g)].map((match) => list.slice(match.index, match.index + 400));
  assert.ok(buttons.length >= 4, "refresh, picker, next, first");
  for (const tag of buttons) assert.match(tag, /min-h-console-tap/, "every control is 44px");
  assert.match(list, /\$\{FOCUS\}/, "the shared focus ring");
});
