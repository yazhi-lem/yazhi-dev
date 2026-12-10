/** The console's sign-in contract, as the browser sees it.

    A#2 owns the routes; this guards what the UI promises about them: the CSRF
    header on every mutation, no secret in browser storage, no demo credential,
    per-code error copy, and `/console/login` outside the shell it signs into.
    Reads sources as text, so it needs no build step. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const client = code(read("src/lib/console/session-client.tsx"));
const login = code(read("src/components/console/ConsoleLogin.tsx"));
const rail = code(read("src/components/console/ConsoleRail.tsx"));
const signedOut = code(read("src/components/console/ConsoleSignedOut.tsx"));
const components = (function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : entry.name.endsWith(".tsx") ? [join(dir, entry.name)] : []
  );
})(join(root, "src/components/console")).map((file) => code(readFileSync(file, "utf8")));

test("the mirrored contract carries every A#2 code and both caller kinds", () => {
  const codes = ["not_configured", "upstream_unavailable", "unauthenticated", "forbidden", "cross_site",
    "not_elevated", "not_found", "conflict", "rate_limited", "invalid_argument", "internal"];
  for (const name of codes) assert.ok(client.includes(`"${name}"`), `session client is missing ${name}`);
  assert.match(client, /kind: "operator"[\s\S]{0,140}kind: "tenant"/, "both caller kinds");
});

test("no secret is persisted, refetched, or shipped as a demo credential", () => {
  for (const source of [client, ...components]) {
    assert.doesNotMatch(source, /localStorage|sessionStorage|document\.cookie|indexedDB/, "no client storage");
    assert.doesNotMatch(source, /aarav@yazhi\.ai|••••/, "no demo credential");
    assert.doesNotMatch(source, /value="/, "no literal prefill on an input");
  }
  for (const source of components) assert.doesNotMatch(source, /\bfetch\(/, "only the session client fetches");
});

test("the CSRF header goes out on every mutation, and only this file names it", () => {
  assert.match(client, /const CSRF_HEADER = "x-yazhi-csrf"/);
  assert.ok((client.match(/\[CSRF_HEADER\]/g) ?? []).length >= 2, "mutations must attach the header");
  assert.match(client, /res\.status === 403/, "403 is inspected, not swallowed");
  assert.match(client, /error\?\.code === "cross_site"/, "only cross_site retries");
  assert.match(client, /if \(error\.code === "cross_site"\) return "Your session changed/, "cross_site has its own words");
  for (const source of components) assert.doesNotMatch(source, /x-yazhi-csrf/, "no hand-rolled header");
});

test("the platform key is masked, unforgettable, and cleared after a try", () => {
  const at = login.indexOf('id="console-key"');
  const field = login.slice(at - 120, at + 260);
  assert.match(field, /type="password"/, "the key is masked");
  assert.match(field, /autoComplete="off"/, "the browser must not remember it");
  assert.match(login, /setApiKey\(""\)/, "the key is cleared after an attempt");
});

test("signed out leads to the sign-in route, which lives outside the shell", () => {
  assert.match(signedOut, /href="\/console\/login"/, "the gate links to /console/login");
  assert.match(rail, /router\.push\("\/console\/login\?signedOut=1"\)/, "sign-out lands on the flagged route");
  assert.ok(existsSync(join(root, "src/app/console/(shell)/layout.tsx")), "the shell is a route group");
  assert.ok(existsSync(join(root, "src/app/console/(shell)/page.tsx")), "/console lives inside it");
  assert.ok(existsSync(join(root, "src/app/console/login/page.tsx")), "/console/login exists");
  assert.equal(existsSync(join(root, "src/app/console/(shell)/login")), false, "login must not be in the shell");
  assert.equal(existsSync(join(root, "src/app/console/page.tsx")), false, "the old ungrouped page is gone");
});
