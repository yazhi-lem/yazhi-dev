/** `/console/health`, as the browser sees it.

    `/api/console/monitoring` needs an operator and no elevation, so this page
    is read-only: no start/stop, no probe, no command block, and no connection
    address to echo. The guards below hold that line: the rail item is live only
    because the page exists, nothing internal leaks, nothing is invented, the
    model roster comes from the wire, and every control is a 44px target. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const health = code(read("src/components/console/ConsoleHealth.tsx"));
const reads = code(read("src/lib/console/reads.tsx"));
const nav = code(read("src/lib/console/nav.ts"));
const page = code(read("src/app/console/(shell)/health/page.tsx"));
const ui = code(read("src/components/console/console-ui.tsx"));

test("the rail item is live because the page exists", () => {
  assert.match(nav, /id: "health"[^}]*ready: true/, "health is ready in the nav model");
  assert.ok(existsSync(join(root, "src/app/console/(shell)/health/page.tsx")), "and the page is there");
  assert.match(page, /<ConsoleSignedOut>[\s\S]{0,80}<ConsoleHealth \/>/, "behind the session gate");
  assert.doesNotMatch(page, /useConsoleReads|fetch\(/, "the page reads nothing itself");
});

test("no internal host, target, port or command is reconstructed", () => {
  for (const source of [health, reads, page]) {
    assert.doesNotMatch(source, /localhost|50051|YAZHI_GRPC|grpcurl|--insecure|yazhi serve/, "no connection details");
    assert.doesNotMatch(source, /process\.env/, "no environment read");
  }
  assert.doesNotMatch(health, /setGatewayState|Ask Yazhi|Start & verify|Copy command/, "no demo scaffolding");
  assert.doesNotMatch(health, /<table/, "390px-safe: no table");
});

test("nothing is invented and the read is not a mutation", () => {
  assert.doesNotMatch(health, /value=\{?\s*["']\d/, "no literal metric");
  assert.doesNotMatch(health, /\b(restart|reboot|start|stop|probe)\b/i, "read-only page");
  assert.match(health, /onClick=\{reload\}/, "the only control re-reads");
  assert.match(health, /when\(health\.lastAuditTs\)/, "the audit timestamp is surfaced");
});

test("the model roster comes from the wire, through the mapper", () => {
  assert.match(reads, /workers: Object\.entries\(obj\(models\.workers\)\)/, "workers mapped, not invented");
  assert.match(reads, /models: toModels\(found\.models\)/, "carried on the monitoring read");
  assert.match(health, /models\.workers\.map/, "rendered from the view");
  assert.match(health, /models\.note/, "and the note");
});

test("health never renders the elevation it cannot need", () => {
  assert.doesNotMatch(health, /not_elevated|needsElevation/, "no admin-mode branch on an operator-only read");
  assert.match(ui, /not_elevated:/, "the shared table still carries it for pages that do");
});

test("every control is 44px with the console focus ring", () => {
  const buttons = [...health.matchAll(/<button/g)].map((match) => health.slice(match.index, match.index + 400));
  assert.equal(buttons.length, 1, "refresh only");
  for (const tag of buttons) assert.match(tag, /min-h-console-tap/);
  assert.match(health, /\$\{FOCUS\}/, "the shared focus ring");
  assert.equal((health.match(/tracking-/g) ?? []).length, 1, "only the Latin mono eyebrow is tracked");
});

test("the components are rows, drawn from the contract", () => {
  assert.match(health, /health\.components\.map/, "component states rendered");
  assert.match(reads, /components: Object\.entries\(obj\(health\.components\)\)/, "and mapped from the payload");
  assert.match(ui, /export function Row/, "rows come from the shared vocabulary");
});
