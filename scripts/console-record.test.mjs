/** One corpus record, as the browser sees it.

    This is the only slice that renders a record's text, its provenance and its
    attribute map, so the guards are the point: attributes are re-redacted in the
    browser before they are printed, a source may only be an absolute web
    address and never a link, the full text is not sliced, a bad catch-all id
    lands on `not_found` instead of a spinner, and the list module stays free of
    digests. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const detail = code(read("src/components/console/ConsoleRecord.tsx"));
const hook = code(read("src/lib/console/record.ts"));
const page = code(read("src/app/console/(shell)/corpus/[domain]/[...recordId]/page.tsx"));
const list = code(read("src/components/console/ConsoleCorpus.tsx"));
const listHook = code(read("src/lib/console/corpus.tsx"));
const ui = code(read("src/components/console/console-ui.tsx"));

test("attributes are re-redacted in the browser before they are printed", () => {
  assert.match(hook, /const REDACTED = "•••redacted•••"/, "the marker is defined here too");
  assert.match(hook, /\/hash\/i\.test\(key\) \? REDACTED : value/, "the rule is re-applied");
  assert.match(hook, /value: redactForDisplay\(key, str\(value\)\)/, "every pair goes through it");
  assert.match(detail, /\{attribute\.value\}/, "and only the result is rendered");
  assert.doesNotMatch(detail, /dangerouslySetInnerHTML/, "values are inert text");
});

test("a source is only an absolute web address, and never a link", () => {
  assert.match(hook, /parsed\.protocol === "http:" \|\| parsed\.protocol === "https:"/, "http(s) only");
  assert.match(detail, /\{detail\.source \|\| COPY\.notReported\}/, "anything else reads as not reported");
  assert.doesNotMatch(detail, /href=\{[^}]*source/, "provenance never navigates");
  assert.doesNotMatch(detail, /target="_blank"/, "and never opens a new tab");
});

test("the full text is printed, never sliced, and Tamil keeps its leading", () => {
  assert.match(detail, /whitespace-pre-wrap break-words/, "wrapping, not truncation");
  assert.match(detail, /\{detail\.text\}/, "the whole string");
  assert.doesNotMatch(detail, /\.text\.(slice|substring|substr)/, "no code-unit slicing");
  assert.match(detail, /lang=\{detail\.language === "ta" \? "ta" : undefined\}/, "Tamil is marked");
  assert.equal((detail.match(/tracking-/g) ?? []).length, 1, "only the Latin mono eyebrow is tracked");
  assert.doesNotMatch(detail, /lang=\{detail\.language[^\n]*tracking-/, "never on the record text");
});

test("a bad or missing catch-all id lands on not_found", () => {
  assert.match(page, /params: Promise<\{ domain: string; recordId: string\[\] \}>/, "Next 16 types the catch-all as an array");
  assert.match(page, /Array\.isArray\(recordId\) \? recordId\.join\("\/"\) : ""/, "joined safely, or empty");
  assert.match(detail, /code: "not_found"/, "an empty id becomes that state");
  assert.match(ui, /not_found:/, "with copy of its own");
  assert.match(detail, /<StatePanel state=\{state\} onRetry=\{reload\} \/>/, "rendered, not spun");
});

test("the list module still carries no digest", () => {
  for (const source of [list, listHook]) {
    assert.doesNotMatch(source, /sha256|sourceUrl|attributes|parentId/, "the boundary holds");
  }
  assert.match(list, /recordHref\(domain \?\? "", row\.id\)/, "the list only links to the detail");
  assert.match(hook, /str\(provenance\.sha256\)/, "the checksum lives in the detail module alone");
});

test("every control is 44px and nothing is a table", () => {
  for (const source of [detail, list]) {
    for (const match of source.matchAll(/<(button|Link)/g)) {
      assert.match(source.slice(match.index, match.index + 400), /min-h-console-tap/, `44px target at ${match[1]}`);
    }
  }
  assert.doesNotMatch(detail, /<table/, "390px-safe: no table");
  assert.match(detail, /\$\{FOCUS\}/, "the shared focus ring");
});
