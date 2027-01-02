// The same-origin gate shared by the chat, Circle, console and kernel routes.
//   node --test --experimental-strip-types --import ./scripts/api-kernel.hooks.mjs \
//     src/lib/http/same-origin.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

const { NextRequest } = await import("next/server");
const { sameOrigin } = await import("./same-origin.ts");

function post(headers) {
  return new NextRequest("https://yazhi.dev/api/chat", { method: "POST", headers, body: "{}" });
}

test("a matching Origin passes and a foreign or malformed Origin is refused", () => {
  assert.equal(sameOrigin(post({ host: "yazhi.dev", origin: "https://yazhi.dev" })), true);
  assert.equal(sameOrigin(post({ host: "yazhi.dev", origin: "https://evil.example" })), false);
  assert.equal(sameOrigin(post({ host: "yazhi.dev", origin: "null" })), false);
  assert.equal(sameOrigin(post({ host: "yazhi.dev", origin: "not-a-url" })), false);
});

test("a missing Origin is refused unless the browser marks the request same-origin", () => {
  assert.equal(sameOrigin(post({ host: "yazhi.dev" })), false);
  assert.equal(sameOrigin(post({ host: "yazhi.dev", "sec-fetch-site": "cross-site" })), false);
  assert.equal(sameOrigin(post({ host: "yazhi.dev", "sec-fetch-site": "same-site" })), false);
  assert.equal(sameOrigin(post({ host: "yazhi.dev", "sec-fetch-site": "none" })), false);
  assert.equal(sameOrigin(post({ host: "yazhi.dev", "sec-fetch-site": "same-origin" })), true);
});

test("a foreign Origin is refused even when Sec-Fetch-Site claims same-origin", () => {
  assert.equal(
    sameOrigin(post({ host: "yazhi.dev", origin: "https://evil.example", "sec-fetch-site": "same-origin" })),
    false,
  );
});
