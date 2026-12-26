// The builder hub's language list and helpers (src/lib/community/languages.ts).
// /hub?lang= and each card's language chips depend on these; a tag edit that
// breaks them would otherwise fail silently.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bubbleLanguages,
  COMMUNITY_LANGUAGES,
  communityLanguage,
  hubLanguageFilter,
} from "../src/lib/community/languages.ts";

test("23 languages: the 22 of the Eighth Schedule, plus English", () => {
  assert.equal(COMMUNITY_LANGUAGES.length, 23);
  assert.equal(COMMUNITY_LANGUAGES.filter((l) => l.scheduled).length, 22);
  const unscheduled = COMMUNITY_LANGUAGES.filter((l) => !l.scheduled).map((l) => l.tag);
  assert.deepEqual(unscheduled, ["en"]);
});

test("tags are unique, lowercase BCP-47 primary subtags", () => {
  const tags = COMMUNITY_LANGUAGES.map((l) => l.tag);
  assert.equal(new Set(tags).size, tags.length);
  for (const tag of tags) assert.match(tag, /^[a-z]{2,3}$/, tag);
});

test("Tamil first, then the scheduled languages in English alphabetical order, English last", () => {
  assert.equal(COMMUNITY_LANGUAGES[0].tag, "ta");
  assert.equal(COMMUNITY_LANGUAGES.at(-1)?.tag, "en");
  const middle = COMMUNITY_LANGUAGES.slice(1, -1).map((l) => l.en);
  assert.deepEqual(middle, [...middle].sort((a, b) => a.localeCompare(b, "en")));
});

test("only Kashmiri, Sindhi and Urdu are right-to-left", () => {
  const rtl = COMMUNITY_LANGUAGES.filter((l) => l.dir === "rtl").map((l) => l.tag).sort();
  assert.deepEqual(rtl, ["ks", "sd", "ur"]);
});

test("every language has a non-empty native name", () => {
  for (const l of COMMUNITY_LANGUAGES) assert.ok(l.native.trim().length > 0, l.tag);
});

test("communityLanguage matches by primary subtag, case-insensitively", () => {
  assert.equal(communityLanguage("ta-IN")?.tag, "ta");
  assert.equal(communityLanguage("TE")?.tag, "te");
  assert.equal(communityLanguage("ur-PK")?.dir, "rtl");
  assert.equal(communityLanguage("xx"), undefined);
  assert.equal(communityLanguage(""), undefined);
  assert.equal(communityLanguage(null), undefined);
  assert.equal(communityLanguage(undefined), undefined);
});

test("hubLanguageFilter accepts known tags only, so a bad ?lang= shows every language", () => {
  assert.equal(hubLanguageFilter(" kn ")?.tag, "kn");
  assert.equal(hubLanguageFilter("??"), undefined);
  assert.equal(hubLanguageFilter("klingon"), undefined);
  assert.equal(hubLanguageFilter(undefined), undefined);
});

test("bubbleLanguages reads v1 languages and lists nothing for v0", () => {
  assert.deepEqual(
    bubbleLanguages({ manifest: { schema: "yazhi.bubble/v1", languages: ["ta-IN", "en"] } }),
    ["ta-IN", "en"]
  );
  assert.deepEqual(bubbleLanguages({ manifest: { schema: "yazhi.bubble/v0" } }), []);
});
