// The /api/console/agent-tools gate, end to end with Next and the Circle
// session stubbed (scripts/api-kernel-stubs) and fetch faked. No install.
//   node --test --experimental-strip-types --import ./scripts/api-kernel.hooks.mjs \
//     src/lib/agent-tools/route.test.mjs
import { registerHooks } from "node:module";
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

// `server-only` is an empty marker; answer it here so the test needs no
// node_modules (the kernel hooks point it into node_modules).
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    return next(specifier, context);
  },
});

const circle = await import("@/lib/circle/session");
const { NextRequest } = await import("next/server");
const { listAgentToolsRoute, callAgentToolRoute, MAX_BODY_BYTES } = await import("./route.ts");

const realFetch = globalThis.fetch;
let calls = [];
const MAINTAINER = { accountId: "acct_maint", email: "m@yazhi.dev", fullName: "M" };

function upstream(reply) {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    const { status = 200, json } = reply(JSON.parse(init.body));
    return new Response(JSON.stringify(json), { status, headers: { "content-type": "application/json" } });
  };
}

const ok = (result) => (body) => ({ json: { jsonrpc: "2.0", id: body.id, result } });

function post(body, headers = {}) {
  return new NextRequest("http://yazhi.test/api/console/agent-tools/kural__kb_lookup", {
    method: "POST",
    headers: { host: "yazhi.test", origin: "http://yazhi.test", "content-type": "application/json", ...headers },
    body,
    ...(body instanceof ReadableStream ? { duplex: "half" } : {}),
  });
}

beforeEach(() => {
  process.env.YAZHI_API_URL = "http://api.test";
  process.env.YAZHI_API_KEY = "site-key";
  process.env.YAZHI_MAINTAINERS = "acct_maint";
  circle.__setAccount(MAINTAINER);
  calls = [];
  upstream(ok({ tools: [] }));
});

afterEach(() => {
  globalThis.fetch = realFetch;
  circle.__setAccount(null);
});

test("a maintainer lists the tools this site's key may call", async () => {
  upstream(ok({ tools: [{ name: "kural__kb_lookup", description: "KB", inputSchema: { type: "object" } }] }));
  const res = await listAgentToolsRoute();
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.tools[0].name, "kural__kb_lookup");
  assert.equal(calls[0].url, "http://api.test/mcp");
  assert.equal(calls[0].init.headers.Authorization, "Bearer site-key");
});

test("nobody signed in is 401, a non-maintainer is 403, and neither reaches yazhi-api", async () => {
  circle.__setAccount(null);
  assert.equal((await listAgentToolsRoute()).status, 401);
  circle.__setAccount({ accountId: "acct_other", email: "o@x.test" });
  assert.equal((await listAgentToolsRoute()).status, 403);
  assert.equal((await callAgentToolRoute(post("{}"), "kural__kb_lookup")).status, 403);
  assert.equal(calls.length, 0);
});

test("with no key configured the routes say so and never call out", async () => {
  delete process.env.YAZHI_API_KEY;
  const res = await listAgentToolsRoute();
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error.code, "not_configured");
  assert.equal(calls.length, 0);
});

test("a cross-site call is refused before the session is read", async () => {
  circle.__setAccount(null);
  const res = await callAgentToolRoute(post("{}", { origin: "https://evil.test" }), "kural__kb_lookup");
  assert.equal(res.status, 403);
  assert.equal(calls.length, 0);
});

test("a maintainer's call reaches the tool with their arguments", async () => {
  upstream(ok({ content: [{ type: "text", text: '[{"article_id":"kb-1"}]' }], isError: false }));
  const res = await callAgentToolRoute(post('{"arguments":{"query":"vpn"}}'), "kural__kb_lookup");

  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).result, { isError: false, data: [{ article_id: "kb-1" }], untrusted: true });
  assert.deepEqual(calls[0].body.params, { name: "kural__kb_lookup", arguments: { query: "vpn" } });
});

test("a declared oversized body is 413 before it is read", async () => {
  const res = await callAgentToolRoute(
    post("{}", { "content-length": String(MAX_BODY_BYTES + 1) }),
    "kural__kb_lookup"
  );
  assert.equal(res.status, 413);
  assert.equal(calls.length, 0);
});

test("a chunked body stops being read once it passes the cap", async () => {
  const chunk = new TextEncoder().encode("x".repeat(1024));
  let pulled = 0;
  const endless = new ReadableStream({
    pull(controller) {
      pulled += 1;
      if (pulled > 1000) controller.close();
      else controller.enqueue(chunk);
    },
  });

  const res = await callAgentToolRoute(post(endless), "kural__kb_lookup");

  assert.equal(res.status, 413);
  assert.equal(calls.length, 0);
  assert.ok(pulled * chunk.length <= MAX_BODY_BYTES + 4 * chunk.length, `read ${pulled} chunks`);
});

test("an unexpected failure keeps yazhi-api's reference and nothing else", async () => {
  upstream((b) => ({
    json: { jsonrpc: "2.0", id: b.id, error: { code: -32603, message: "tool call failed (ref 3f9a2c1b7d04)" } },
  }));
  const res = await callAgentToolRoute(post('{"arguments":{"query":"q"}}'), "kural__kb_lookup");
  const body = await res.json();

  assert.equal(res.status, 502);
  assert.equal(body.error.ref, "3f9a2c1b7d04");
  assert.match(body.error.message, /3f9a2c1b7d04/);
});
