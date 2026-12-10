/** The console's Tamil and locale plumbing.

    The site's default locale is Tamil, so this is the guard that keeps the
    console honest about it: formatters come from the locale-aware hook instead
    of module-level constants that bake in the browser's locale, Tamil content is
    marked through one helper so the console's `[lang="ta"]` typography applies,
    and no unreviewed Tamil copy is written into a component. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const components = readdirSync(join(root, "src/components/console"))
  .filter((name) => name.endsWith(".tsx"))
  .map((name) => ({ name, source: code(read(`src/components/console/${name}`)) }));
const intl = code(read("src/lib/console/intl.ts"));
const corpus = components.find((entry) => entry.name === "ConsoleCorpus.tsx").source;
const record = components.find((entry) => entry.name === "ConsoleRecord.tsx").source;

test("no console component builds its own formatter", () => {
  for (const { name, source } of components) {
    assert.doesNotMatch(source, /new Intl\.(NumberFormat|DateTimeFormat|RelativeTimeFormat|Collator)/, `${name} must use the hook`);
  }
  assert.match(intl, /export function useConsoleIntl\(\): ConsoleIntl/, "the hook exists");
});

test("every locale maps to an Indian BCP-47 tag, and undefined never reaches Intl", () => {
  assert.match(intl, /const TAG: Record<Locale, string> = \{ ta: "ta-IN", en: "en-IN", hi: "hi-IN" \}/, "the mapping");
  for (const tag of ["ta-IN", "en-IN", "hi-IN"]) {
    assert.match(intl, new RegExp(`new Intl\\.NumberFormat\\(tag\\)|Intl\\.NumberFormat\\(tag,`), `${tag} drives the formatters`);
  }
  assert.doesNotMatch(intl, /new Intl\.[A-Za-z]+\(undefined/, "no host-locale default");
  assert.match(intl, /const cache = new Map<Locale, ConsoleIntl>\(\)/, "built once per locale");
  assert.match(intl, /dateStyle: "medium", timeStyle: "short"/, "one date shape, localized by tag");
});

test("Tamil marking goes through one helper", () => {
  assert.match(intl, /export function tamilProps\(language: string\): \{ lang\?: "ta" \}/, "the helper");
  assert.match(intl, /return language === "ta" \? \{ lang: "ta" \} : \{\}/, "strictly Tamil only");
  for (const { name, source } of components) {
    assert.doesNotMatch(source, /lang=\{\w+\.?\w* === "ta" \? "ta" : undefined\}/, `${name} must not hand-roll lang`);
  }
  assert.ok((corpus.match(/tamilProps\(/g) ?? []).length >= 2, "title and preview are marked");
  assert.ok((record.match(/tamilProps\(/g) ?? []).length >= 4, "title, subtitle, text and attributes are marked");
});

test("marked Tamil is never letter-spaced", () => {
  for (const { name, source } of components) {
    for (const line of source.split("\n")) {
      if (!line.includes("tamilProps(")) continue;
      assert.doesNotMatch(line, /tracking-/, `${name}: Tamil line must not be tracked`);
    }
  }
});

test("no unreviewed Tamil copy ships in a component", () => {
  const tamil = /[\u0B80-\u0BFF]/;
  for (const { name, source } of components) {
    assert.doesNotMatch(source, tamil, `${name} carries Tamil copy without native review`);
  }
  assert.match(read("src/components/console/ConsoleRecord.tsx"), /lang=\{detail\.language|tamilProps/, "marking is not the same as copy");
});

test("no copy concatenation and no manual grouping", () => {
  for (const { name, source } of components) {
    assert.doesNotMatch(source, /['"][^'"]{2,}['"]\s*\+\s*['"]/, `${name} concatenates copy`);
    assert.doesNotMatch(source, /toLocaleString\(\)|\.replace\(\/\\B/, `${name} groups digits by hand`);
  }
});

test("no live region was added around a formatter", () => {
  for (const { name, source } of components) {
    assert.doesNotMatch(source, /aria-live/, `${name} must not add a live region`);
    for (const line of source.split("\n")) {
      if (line.includes("aria-live")) assert.doesNotMatch(line, /intl\./, `${name}: a live region must not wrap a formatter`);
    }
  }
  const statuses = components.reduce((total, entry) => total + (entry.source.match(/role="status"/g) ?? []).length, 0);
  assert.equal(statuses, 2, "the sign-out notice and the elevation status, no more");
});
