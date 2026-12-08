/** Normaliser tests for the insight read endpoints — no channel, no server. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { ConsoleError } from "./error.ts";
import { graphemePreview, parseRecordsQuery, toAccess, toDomainQuality, toModels, toPipeline, toQuality, toRecord, toRecords } from "./insight.ts";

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

test("toDomainQuality maps stats, coverage and reports", () => {
  const d = toDomainQuality({ domain: "legal", label: "Legal", has_corpus: true, coverage_pct: 91.5, validated_parents: 9, total_parents: 10, stats: { record_count: 12 }, reports: [{ record_id: "a", status: "pass" }] });
  assert.equal(d.coveragePct, 91.5);
  assert.equal(d.validatedParents, 9);
  assert.equal(d.stats.recordCount, 12);
  assert.equal(d.reports[0].status, "pass");
});

test("toRecords maps records, facets and pagination", () => {
  const page = toRecords({ records: [{ domain: "legal", record_id: "a", preview: "p" }], next_page_token: "50", total_size: 60, facets: [{ field: "language", values: [{ value: "ta", count: 60 }] }] });
  assert.equal(page.records[0].recordId, "a");
  assert.equal(page.nextPageToken, "50");
  assert.equal(page.totalSize, 60);
  assert.equal(page.facets[0].values[0].value, "ta");
});

test("toRecord keeps full text, redacts hash attributes and previews by grapheme", () => {
  const text = "கு".repeat(400);
  const record = toRecord({ domain: "legal", record_id: "a", text, text_length: text.length, provenance: { source_url: "u", sha256: "a".repeat(64), sha_valid: true }, attributes: { key_hash: "secret", act_id: "a" } });
  assert.equal(record.text, text);
  assert.equal(record.preview, "கு".repeat(240));
  assert.equal(record.attributes.key_hash, "•••redacted•••");
  assert.equal(record.attributes.act_id, "a");
  assert.equal(record.provenance.sha256, "a".repeat(64));
});

test("redaction matches a whole hash segment only, and keeps other values", () => {
  const record = toRecord({
    domain: "legal", record_id: "a", text: "x",
    attributes: { key_hash: "secret", hash: "secret", hashtag: "#sangam", act_id: "a", year: 2024, flagged: true },
  });
  assert.equal(record.attributes.key_hash, "•••redacted•••");
  assert.equal(record.attributes.hash, "•••redacted•••");
  assert.equal(record.attributes.hashtag, "#sangam");
  assert.equal(record.attributes.act_id, "a");
  assert.equal(record.attributes.year, "2024");
  assert.equal(record.attributes.flagged, "true");
});

test("the preview is always re-cut from text, never an upstream code-unit cut", () => {
  const text = "கு".repeat(400);
  // A broken upstream preview: 240 code units is 120 aksharas, mid-cluster.
  const record = toRecord({ domain: "legal", record_id: "a", text, preview: text.slice(0, 240) });
  assert.equal(record.preview, "கு".repeat(240));
  assert.equal(record.preview.includes("\u0BCD\u0BCD"), false);
});

test("graphemePreview never splits a Tamil cluster", () => {
  assert.equal(graphemePreview("கு", 1), "கு");
  assert.equal(graphemePreview("கா", 1), "கா");
});

test("parseRecordsQuery rejects bad domain, size, provenance and facet pairs", () => {
  const bad = (s) => assert.throws(() => parseRecordsQuery(new URLSearchParams(s)), (e) => e instanceof ConsoleError && e.status === 400 && e.code === "invalid_argument");
  assert.equal(parseRecordsQuery(new URLSearchParams("domain=legal&pageSize=50")).pageSize, 50);
  bad("");
  bad("domain=legal&pageSize=0");
  bad("domain=legal&pageSize=501");
  bad("domain=legal&pageSize=1.5");
  bad("domain=legal&provenance=bogus");
  bad("domain=legal&facetField=language");
  bad(`domain=legal&query=${"x".repeat(201)}`);
});
