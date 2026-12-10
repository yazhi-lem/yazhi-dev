/** The console's top utility bar.

    Three controls, each backed by something real: a health pill whose word comes
    from `/api/console/monitoring`, a locale toggle over the existing
    `setLocale()` persistence, and a Light/Dark toggle whose choice the server
    renders from a cookie. The guards below keep it that way — no port string, no
    dead search box, no state carried by colour alone, and no storage calls inside
    a component. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const header = code(read("src/components/console/ConsoleHeader.tsx"));
const health = code(read("src/lib/console/health-status.ts"));
const localeToggle = code(read("src/components/console/ConsoleLocaleToggle.tsx"));
const themeToggle = code(read("src/components/console/ConsoleThemeToggle.tsx"));
const theme = code(read("src/lib/console/theme.ts"));
const consoleLayout = code(read("src/app/console/layout.tsx"));
const shellLayout = code(read("src/app/console/(shell)/layout.tsx"));
const components = readdirSync(join(root, "src/components/console"))
  .filter((name) => name.endsWith(".tsx"))
  .map((name) => ({ name, source: code(read(`src/components/console/${name}`)) }));

test("no fake telemetry and no dead control in the bar", () => {
  for (const banned of ["50051", "gRPC", "LOCAL ·", "⌘K", 'placeholder="Search']) {
    assert.equal(header.includes(banned), false, `the header must not carry ${banned}`);
  }
  assert.doesNotMatch(header, /<input/, "no inert search field");
});

test("the health pill says only what the contract says", () => {
  assert.match(health, /key === "ok"\) return \{ label: "Healthy"/, "ok → Healthy");
  assert.match(health, /key === "degraded"\) return \{ label: "Degraded"/, "degraded → Degraded");
  assert.match(health, /label: "No API"/, "not_configured → No API");
  assert.match(health, /label: "Unavailable"/, "everything else is Unavailable");
  assert.match(header, /<Badge tone=\{health\.tone\}>\{health\.label\}<\/Badge>/, "a word, never colour alone");
});

test("the pill reads monitoring only, through the shared read", () => {
  assert.match(health, /\/api\/console\/monitoring/, "one monitoring read");
  assert.doesNotMatch(health, /\/api\/console\/overview/, "the bar must not trigger an insight read");
  assert.doesNotMatch(health, /\bfetch\(/, "it goes through read(), not its own fetch");
  assert.match(health, /import \{ read \} from "@\/lib\/console\/reads"/, "the shared read helper");
});

test("the locale toggle offers two locales and borrows the endonym", () => {
  assert.match(localeToggle, /const CONSOLE_LOCALES = \["ta", "en"\] as const/, "two locales, no hi");
  assert.match(localeToggle, /LOCALE_META\.ta\.nativeName/, "the Tamil name comes from data");
  assert.match(localeToggle, /onClick=\{\(\) => setLocale\(value\)\}/, "wired to setLocale");
  assert.match(localeToggle, /aria-pressed=\{locale === value\}/, "the current locale is pressed");
});

test("the Tamil endonym keeps its language and its tracking", () => {
  assert.match(localeToggle, /\{\.\.\.tamilProps\(value\)\}/, "marked through the one helper");
  for (const line of localeToggle.split("\n")) {
    if (line.includes("tamilProps")) assert.doesNotMatch(line, /tracking-/, "never letter-spaced");
  }
  const tamil = /[\u0B80-\u0BFF]/;
  for (const { name, source } of components) {
    assert.doesNotMatch(source, tamil, `${name} must not hardcode Tamil copy`);
  }
});

test("the theme choice is written to both stores and read by the server", () => {
  assert.match(theme, /export const THEME_KEY = "yazhi-theme"/, "one key");
  assert.match(theme, /localStorage\.setItem\(THEME_KEY, next\)/, "the client mirror");
  assert.match(theme, /document\.cookie = `\$\{THEME_KEY\}=\$\{next\}/, "and the cookie the server reads");
  assert.match(theme, /setAttribute\("data-theme", next\)/, "applied in place, no round trip");
  assert.match(consoleLayout, /clampTheme\(\(await cookies\(\)\)\.get\(THEME_KEY\)/, "the layout reads it");
  assert.match(consoleLayout, /data-theme=\{theme\}/, "and renders it before the first paint");
  assert.match(shellLayout, /clampTheme\(\(await cookies\(\)\)\.get\(THEME_KEY\)/, "the shell seeds the toggle from the same value");
  for (const { name, source } of components) {
    assert.doesNotMatch(source, /localStorage|sessionStorage|document\.cookie/, `${name} must not touch storage`);
  }
});

test("an unknown palette value clamps to light", () => {
  assert.match(theme, /export const clampTheme = \(value: string \| null \| undefined\): ConsoleTheme =>/, "one clamp");
  assert.match(theme, /value === "dark" \? "dark" : "light"/, "only dark is dark");
});

test("every control is 44px with the shared ring", () => {
  for (const source of [localeToggle, themeToggle]) {
    const buttons = [...source.matchAll(/<button/g)].map((match) => source.slice(match.index, match.index + 420));
    assert.ok(buttons.length >= 1, "one pill template, rendered once per mode");
    for (const tag of buttons) assert.match(tag, /min-h-console-tap/, "44px target");
    assert.match(source, /\$\{FOCUS\}/, "the shared focus ring");
  }
  const statuses = components.reduce((total, entry) => total + (entry.source.match(/role="status"/g) ?? []).length, 0);
  assert.equal(statuses, 2, "no new live region in the bar");
});

test("390px: the bar wraps and sheds what it must", () => {
  assert.match(header, /flex min-h-console-header flex-wrap items-center/, "the header wraps");
  assert.match(header, /ms-auto flex flex-wrap items-center justify-end/, "the utility group wraps");
  assert.match(header, /hidden sm:inline-flex.*\n?.*Badge/, "the health pill waits for sm");
  assert.match(header, /hidden rounded-console-full.*sm:inline/, "the CONSOLE badge waits for sm");
  for (const { name, source } of components) {
    assert.doesNotMatch(source, /whitespace-nowrap/, `${name} must wrap, not scroll`);
  }
});
