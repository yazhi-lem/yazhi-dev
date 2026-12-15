/** Normaliser tests for the insight read endpoints — no channel, no server. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { ConsoleError } from "./error.ts";
import { toAccess, toModels, toPipeline, toQuality } from "./insight.ts";

test("toQuality maps snake_case, nested findings and defaults empty arrays", () => {
  const q = toQuality({
    generated_at: "2026-12-02T09:00:00Z", score: 82, total_records: 120,
    domains: [{
      domain: "legal", label: "Legal", has_corpus: true, has_retriever: true,
      model: "nyaya-1", score: 80, coverage_pct: 91.5,
      findings: [{ code: "PROVENANCE_STUB", severity: "warn", count: 3, examples: ["a"] }],
    }],
  });
  assert.equal(q.generatedAt, "2026-12-02T09:00:00Z");
  assert.equal(q.domains[0].coveragePct, 91.5);
  assert.equal(q.domains[0].findings[0].examples[0], "a");
  assert.deepEqual(q.domains[0].reports, []);
  assert.deepEqual(q.domains[0].stats.facets, []);
});

test("toPipeline keeps unparsed_lines and defaults missing arrays", () => {
  const p = toPipeline({ total_failures: 4, unparsed_lines: 7, failures_by_stage: [{ stage: "ocr", count: 4 }] });
  assert.equal(p.totalFailures, 4);
  assert.equal(p.unparsedLines, 7);
  assert.equal(p.failuresByStage[0].stage, "ocr");
  assert.deepEqual(p.stuckItems, []);
  assert.deepEqual(p.recentFailures, []);
});

test("toAccess preserves the -1 sentinel and a closed database", () => {
  const a = toAccess({ database_present: false, keys: { total: 0, oldest_active_days: -1 }, sessions: {}, audit: {} });
  assert.equal(a.databasePresent, false);
  assert.equal(a.keys.oldestActiveDays, -1);
  assert.deepEqual(a.keys.byRole, {});
  assert.deepEqual(a.audit.recent, []);
  assert.equal(a.note, "");
});

test("toModels maps the worker roster and note", () => {
  const m = toModels({ workers: { adhan: "http://localhost:8000" }, note: "local" });
  assert.deepEqual(m.workers, { adhan: "http://localhost:8000" });
  assert.equal(m.note, "local");
});

test("every normaliser fails closed on a missing top-level object", () => {
  for (const fn of [toQuality, toPipeline, toAccess, toModels]) {
    assert.throws(() => fn(null), (err) => err instanceof ConsoleError && err.status === 502 && err.code === "internal");
  }
});
