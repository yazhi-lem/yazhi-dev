/** Operator admin mode, as the browser sees it.

    A#2 owns the elevation routes and keeps the admin token in an httpOnly
    cookie. Everything here guards the UI side of that bargain: an operator-only
    control, no token or cookie name in the client, both calls routed through the
    session client (so CSRF and the cross_site retry are inherited), a reasoned
    1–200 character request, distinct copy for forbidden and not_elevated, and a
    readout that believes the server rather than a local clock.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const elevation = code(read("src/components/console/ConsoleElevation.tsx"));
const rail = code(read("src/components/console/ConsoleRail.tsx"));
const client = code(read("src/lib/console/session-client.tsx"));

test("elevation is mounted only for an operator caller", () => {
  assert.match(rail, /caller\.kind === "operator" \? <ConsoleElevation /, "operator-gated render");
  assert.equal(rail.match(/<ConsoleElevation /g)?.length, 1, "rendered exactly once");
  assert.match(rail, /import \{ ConsoleElevation \} from "\.\/ConsoleElevation"/, "imported once");
  assert.doesNotMatch(elevation, /kind === "tenant"|caller\.kind/, "the control never inspects caller kind itself");
});

test("no admin token and no cookie name reaches the client", () => {
  for (const source of [elevation, rail, client]) {
    assert.doesNotMatch(source, /admin_token|adminToken|yz_console_admin/, "token stays server-side");
  }
});

test("both elevation calls go through the session client", () => {
  assert.doesNotMatch(elevation, /\bfetch\(/, "the control does not fetch");
  assert.doesNotMatch(elevation, /x-yazhi-csrf/, "the control does not hand-roll CSRF");
  assert.match(client, /elevate: \(reason\) => send\("\/api\/console\/session\/elevate", "POST", \{ reason \}\)/);
  assert.match(client, /exitElevation: \(\) => send\("\/api\/console\/session\/elevate", "DELETE"\)/);
});

test("the reason is required, trimmed and bounded to 200", () => {
  assert.match(elevation, /const REASON_MAX = 200/);
  assert.match(elevation, /maxLength=\{REASON_MAX\}/, "the input cannot exceed the server's limit");
  assert.match(elevation, /required/, "an empty reason is refused before the call");
  assert.match(elevation, /const trimmed = reason\.trim\(\)/);
  assert.match(elevation, /trimmed\.length < 1 \|\| trimmed\.length > REASON_MAX/);
  assert.match(elevation, /htmlFor="console-admin-reason"/, "the field is labelled");
});

test("forbidden and not_elevated read differently from a generic refusal", () => {
  assert.match(client, /error\.code === "forbidden"\) return "This key cannot enter admin mode\."/);
  assert.match(client, /error\.code === "not_elevated"\) return "Admin mode has expired\. Enter it again\."/);
});

test("the readout believes the server and does not chatter at a screen reader", () => {
  assert.match(elevation, /adminMode\.expiresAt/, "the absolute expiry is the fact shown");
  assert.doesNotMatch(elevation, /localStorage|sessionStorage|document\.cookie/, "no local clock or storage");
  assert.match(elevation, /role="status"/, "the state change is announced");
  assert.match(elevation, /aria-hidden="true"[\s\S]{0,400}minutesLeft/, "the ticking text is excluded from the live region");
  assert.match(elevation, /window\.addEventListener\("focus", onFocus\)/, "focus re-reads the session");
  assert.doesNotMatch(elevation, /setInterval\([^)]*reload/, "no polling of the session");
});

test("every interactive target is 44px with the console focus ring", () => {
  // A window, not a tag match: an `onClick={() => …}` arrow contains a `>`.
  const buttons = [...elevation.matchAll(/<button/g)].map((match) => elevation.slice(match.index, match.index + 400));
  assert.equal(buttons.length, 3, "exit, disclosure and confirm");
  for (const tag of buttons) assert.match(tag, /min-h-console-tap/, `44px target: ${tag.slice(0, 50)}`);
  assert.match(elevation, /min-h-console-tap w-full rounded-console/, "the reason field is 44px too");
  assert.match(elevation, /focus-visible:outline-console-primary/, "the shared focus ring");
  assert.match(elevation, /aria-expanded=\{open\}/, "the disclosure is announced");
});
