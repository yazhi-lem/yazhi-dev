/** The console and workspaces must not claim what nothing measures: compliance,
    residency, uptime or foreign-model agents. Run via `npm run test:console`. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function sources(rel) {
  return readdirSync(join(root, rel), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

const UNPROVEN = [
  /DPDP[ _-]?Compliant/i,
  /zero[ _-](data |external |third-party )*(data |external )?egress/i,
  /data stays in india/i,
  /sovereign services[^.]*online/i,
  /TAX INVOICE \/ STATEMENT/,
];

test("no console or workspace source states an unmeasured compliance or residency claim", () => {
  for (const file of [...sources("src/components/console"), ...sources("packages/workspace/src")]) {
    const text = readFileSync(file, "utf8");
    for (const claim of UNPROVEN) assert.doesNotMatch(text, claim, `${file} claims ${claim}`);
  }
});

test("the audit log ships no invented events and health no invented components", () => {
  const read = (page) => readFileSync(join(root, "src/components/console/pages", page), "utf8");
  assert.match(read("AuditLogPage.tsx"), /const AUDIT_LOGS: AuditEntry\[\] = \[\];/);
  assert.doesNotMatch(read("SystemHealthPage.tsx"), /99\.\d+%|Mumbai|Chennai|Bengaluru/);
  assert.doesNotMatch(read("PlaygroundPage.tsx"), /Math\.random/);
});

test("health says unreachable, not ok, when a configured yazhi-api does not answer", async () => {
  const { GET } = await import("@/app/api/console/health/route");
  const realFetch = globalThis.fetch;
  process.env.YAZHI_API_URL = "https://api.test";
  globalThis.fetch = async () => { throw new Error("down"); };
  try {
    const body = await (await GET()).json();
    assert.equal(body.mode, "unreachable");
    assert.equal(body.status, "degraded");
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.YAZHI_API_URL;
  }
});
