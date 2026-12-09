/** The overview's read side, as the browser sees it. A#3 owns
    `/api/console/monitoring` (operator) and `/api/console/overview` (operator +
    admin mode); this guards what the page promises about both. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const reads = code(read("src/lib/console/reads.tsx"));
const overview = code(read("src/components/console/ConsoleOverview.tsx"));
const page = code(read("src/app/console/(shell)/page.tsx"));
const ui = code(read("src/components/console/console-ui.tsx"));

test("every refusal keeps its own meaning, and insight waits for admin mode", () => {
  for (const key of ["not_elevated", "forbidden", "unauthenticated", "not_configured", "upstream_unavailable"]) {
    assert.ok(ui.includes(`${key}:`), `missing copy for ${key}`);
  }
  assert.match(ui, /REFUSALS\[state\.code\] \?\? state\.message/, "coded copy first");
  assert.doesNotMatch(ui, /Something went wrong/, "no one-size-fits-all failure");
  assert.match(reads, /if \(!elevated\) return;/, "no insight fetch without admin mode");
  assert.match(reads, /insight: elevated \? insight : \(\{ status: "idle" \}/, "idle, not failed");
  assert.match(overview, /COPY\.needsElevation/, "and the page says why");
});

test("no invented figure, no serialised response, no secret, no spread", () => {
  assert.doesNotMatch(read("src/components/console/ConsoleOverview.tsx"), /₹|12\.4%|15,000/, "not even in prose");
  assert.doesNotMatch(overview, /\brequests\b/i, "no request metric");
  assert.doesNotMatch(overview, /value=\{?\s*["']?\d/, "no literal number used as a value");
  for (const source of [reads, overview]) {
    assert.doesNotMatch(source, /JSON\.stringify|dangerouslySetInnerHTML|__html/, "no raw payload in the DOM");
    assert.doesNotMatch(source, /admin_token|Bearer|yz_console_key|yz_console_admin/, "no secret name");
    assert.doesNotMatch(source, /\.\.\./, "views are built field by field, never spread");
  }
  for (const view of ["ConsoleHealthView", "ConsoleQualityView", "ConsolePipelineView", "ConsoleAccessView", "ConsoleMonitoringView", "ConsoleOverviewView"]) {
    assert.ok(reads.includes(`export interface ${view}`), `missing ${view}`);
  }
  assert.match(reads, /const num = \(value: unknown\): number/, "unknown input is narrowed, not cast");
});

test("controls are 44px, metrics are tabular, and the page sits behind the gate", () => {
  for (const source of [overview, ui]) {
    const buttons = [...source.matchAll(/<button/g)].map((match) => source.slice(match.index, match.index + 400));
    for (const tag of buttons) assert.match(tag, /min-h-console-tap/, "every control is 44px");
  }
  assert.match(overview, /<button type="button" onClick={reload}/, "the elevation hint keeps a Retry");
  assert.match(ui, /unauthenticated[\s\S]{0,300}href="\/console\/login"[^>]*min-h-console-tap/, "401 keeps its way back, 44px");
  assert.match(ui, /tabular-nums/, "metrics are tabular in the shared row and figure");
  assert.equal((overview.match(/tracking-/g) ?? []).length, 1, "only the Latin mono eyebrow is tracked");
  assert.match(page, /<ConsoleSignedOut>[\s\S]{0,80}<ConsoleOverview \/>[\s\S]{0,40}<\/ConsoleSignedOut>/);
  assert.doesNotMatch(page, /useConsoleReads|fetch\(/, "the page does not read privileged data itself");
});
