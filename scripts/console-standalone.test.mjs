import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

test("all 18 standalone console routes and 2 redirects exist", () => {
  const expectedPages = [
    "src/app/console/page.tsx",
    "src/app/console/catalog/page.tsx",
    "src/app/console/playground/page.tsx",
    "src/app/console/docs/page.tsx",
    "src/app/console/keys/page.tsx",
    "src/app/console/api-keys/page.tsx",
    "src/app/console/usage/page.tsx",
    "src/app/console/apps/page.tsx",
    "src/app/console/team/page.tsx",
    "src/app/console/audit/page.tsx",
    "src/app/console/audit-log/page.tsx",
    "src/app/console/settings/page.tsx",
    "src/app/console/health/page.tsx",
    "src/app/console/(auth)/layout.tsx",
    "src/app/console/(auth)/login/page.tsx",
    "src/app/console/(auth)/forgot-password/page.tsx",
    "src/app/console/(auth)/verify-email/page.tsx",
    "src/app/console/(auth)/workspaces/page.tsx",
    "src/app/console/(auth)/onboarding/personal/page.tsx",
    "src/app/console/(auth)/onboarding/company/page.tsx",
    "src/app/console/(auth)/error/[code]/page.tsx",
  ];
  for (const rel of expectedPages) {
    assert.ok(existsSync(join(root, rel)), `missing ${rel}`);
  }
});

test("console.css is scoped under .console-root and preserves Tamil tracking=0", () => {
  const css = read("src/app/console/console.css");
  assert.doesNotMatch(css, /^@import\s+["']tailwindcss["']/m, "must not duplicate Tailwind import");
  assert.doesNotMatch(css, /^:root\s*\{/m, "must not pollute global :root");
  assert.doesNotMatch(css, /^body\s*\{/m, "must not override global body");
  assert.match(css, /\.console-root\s*\{/, "defines .console-root scope");
  assert.match(css, /\.console-root\[data-theme="light"\]/, "scopes light theme under .console-root");
  assert.match(css, /\.font-tamil[\s\S]*?letter-spacing:\s*0\s*!important/, "never letter-spaces Tamil");
});

test("console client components never embed server-only env secrets", () => {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) files.push(full);
    }
  };
  walk(join(root, "src/components/console"));
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    assert.doesNotMatch(
      src,
      /process\.env\.(YAZHI_API_KEY|YAZHI_CIRCLE_APP_KEY|YAZHI_REGISTRY_SECRET)/,
      `${file} must not reference server secrets`
    );
    assert.doesNotMatch(src, /from\s+['"]react-router-dom['"]/, `${file} must use Next navigation`);
  }
});

const { NextRequest } = await import("next/server");
const { __setAccount, __setAccessToken } = await import("@/lib/circle/session");
const { GET: healthGet } = await import("@/app/api/console/health/route");
const { GET: catalogGet } = await import("@/app/api/console/catalog/route");
const { GET: keysGet } = await import("@/app/api/console/keys/route");
const { GET: overviewGet } = await import("@/app/api/console/overview/route");
const { POST: playgroundPost } = await import("@/app/api/console/playground/run/route");

test("console BFF routes enforce auth (401), sameOrigin (403), bounded body (413), bearer forwarding, and shaped payloads", async () => {
  const prevPortal = process.env.YAZHI_PORTAL_URL;
  const prevFetch = globalThis.fetch;

  try {
    // 1. Unauthenticated requests to gated routes must return 401 even when YAZHI_PORTAL_URL is set.
    process.env.YAZHI_PORTAL_URL = "https://portal.internal.yazhi";
    __setAccount(null);
    __setAccessToken(null);

    const keysUnauth = await keysGet();
    assert.equal(keysUnauth.status, 401);

    const overviewUnauth = await overviewGet();
    assert.equal(overviewUnauth.status, 401);

    const pgUnauth = await playgroundPost(
      new NextRequest("https://yazhi.dev/api/console/playground/run", {
        method: "POST",
        headers: { host: "yazhi.dev", origin: "https://yazhi.dev", "content-type": "application/json" },
        body: JSON.stringify({ prompt: "hi" }),
      })
    );
    assert.equal(pgUnauth.status, 401);

    // 2. Cross-site POST to playground/run must be rejected with 403.
    __setAccount({ accountId: "acct_1", name: "Ari", email: "ari@yazhi.dev", maintainer: false });
    __setAccessToken("tok_test_123");

    const pgCrossSite = await playgroundPost(
      new NextRequest("https://yazhi.dev/api/console/playground/run", {
        method: "POST",
        headers: { host: "yazhi.dev", origin: "https://evil.example", "content-type": "application/json" },
        body: JSON.stringify({ prompt: "hi" }),
      })
    );
    assert.equal(pgCrossSite.status, 403);

    // 3. Oversized POST body (> 32 KiB) must be rejected with 413.
    const pgTooLarge = await playgroundPost(
      new NextRequest("https://yazhi.dev/api/console/playground/run", {
        method: "POST",
        headers: {
          host: "yazhi.dev",
          origin: "https://yazhi.dev",
          "content-type": "application/json",
          "content-length": String(40 * 1024),
        },
        body: "x".repeat(40 * 1024),
      })
    );
    assert.equal(pgTooLarge.status, 413);

    // 4. Upstream calls forward Authorization: Bearer and health/catalog whitelist fields.
    const capturedAuth = [];
    globalThis.fetch = async (url, init = {}) => {
      capturedAuth.push({ url: String(url), auth: new Headers(init.headers).get("authorization") });
      if (String(url).endsWith("/api/portal/health")) {
        return new Response(
          JSON.stringify({
            status: "ok",
            version: "1.2.3",
            region: "in-south-1",
            uptimeSeconds: 420,
            services: [{ name: "avai", status: "up", latencyMs: 12, internalIp: "10.0.0.5" }],
            internalHost: "secret-node-1.internal",
            debugStack: "never-leak",
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (String(url).endsWith("/api/portal/catalog")) {
        return new Response(
          JSON.stringify([
            {
              id: "avai",
              name: "Avai",
              description: "Reasoning",
              category: "llm",
              status: "active",
              models: [{ id: "avai-70b", secretWeightPath: "/mnt/weights" }],
              internalCluster: "gpu-cluster-private",
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (String(url).endsWith("/api/portal/keys")) {
        return new Response(JSON.stringify([{ id: "k1", name: "Default" }]), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (String(url).endsWith("/api/portal/overview")) {
        return new Response(JSON.stringify({ requestsToday: 10 }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ model: "avai-70b", latencyMs: 50 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    const healthRes = await healthGet();
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.mode, "live");
    assert.equal(healthJson.upstream.status, "ok");
    assert.equal(healthJson.upstream.version, "1.2.3");
    assert.equal("internalHost" in healthJson.upstream, false);
    assert.equal("debugStack" in healthJson.upstream, false);
    assert.equal("internalIp" in healthJson.upstream.services[0], false);

    const catalogRes = await catalogGet();
    assert.equal(catalogRes.status, 200);
    const catalogJson = await catalogRes.json();
    assert.equal(catalogJson.mode, "live");
    assert.deepEqual(catalogJson.services, [
      { id: "avai", name: "Avai", description: "Reasoning", category: "llm", status: "active", models: ["avai-70b"] },
    ]);
    assert.equal("internalCluster" in catalogJson.services[0], false);

    assert.equal((await keysGet()).status, 200);
    assert.equal((await overviewGet()).status, 200);
    const pgOk = await playgroundPost(
      new NextRequest("https://yazhi.dev/api/console/playground/run", {
        method: "POST",
        headers: { host: "yazhi.dev", origin: "https://yazhi.dev", "content-type": "application/json" },
        body: JSON.stringify({ prompt: "hello" }),
      })
    );
    assert.equal(pgOk.status, 200);

    assert.equal(capturedAuth.length, 5);
    for (const call of capturedAuth) {
      assert.equal(call.auth, "Bearer tok_test_123", `${call.url} must forward Bearer token`);
    }
  } finally {
    __setAccount(null);
    __setAccessToken(null);
    globalThis.fetch = prevFetch;
    if (prevPortal === undefined) delete process.env.YAZHI_PORTAL_URL;
    else process.env.YAZHI_PORTAL_URL = prevPortal;
  }
});
