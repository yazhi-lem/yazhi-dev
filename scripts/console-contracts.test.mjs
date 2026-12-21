/**
 * Console auth, session, storage, and error-copy contract tests.
 *
 * Run via `npm run test:console`:
 *   node --test --experimental-strip-types \
 *     --import ./scripts/api-kernel.hooks.mjs \
 *     --import ./packages/i18n/scripts/ts-resolve.mjs \
 *     scripts/console-contracts.test.mjs
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

const { NextRequest } = await import("next/server");
const { sameOrigin } = await import("@/lib/circle/session");
const { POST: signInPost } = await import("@/app/api/circle/signin/route");
const { POST: signUpPost } = await import("@/app/api/circle/signup/route");
const { POST: signOutPost } = await import("@/app/api/circle/signout/route");

function walkConsoleComponents(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkConsoleComponents(full));
    else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

test("sameOrigin enforces host match and mutating circle routes reject cross-site POSTs with 403", async () => {
  const crossSiteReq = (url, body) =>
    new NextRequest(url, {
      method: "POST",
      headers: {
        host: "yazhi.dev",
        origin: "https://evil.example",
        "content-type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

  const sameOriginReq = (url, body) =>
    new NextRequest(url, {
      method: "POST",
      headers: {
        host: "yazhi.dev",
        origin: "https://yazhi.dev",
        "content-type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

  assert.equal(sameOrigin(crossSiteReq("https://yazhi.dev/api/circle/signin")), false);
  assert.equal(sameOrigin(sameOriginReq("https://yazhi.dev/api/circle/signin")), true);
  assert.equal(
    sameOrigin(
      new NextRequest("https://yazhi.dev/api/circle/signin", {
        method: "POST",
        headers: { host: "yazhi.dev", origin: "not-a-url" },
      })
    ),
    false
  );

  for (const [name, handler] of [
    ["signin", signInPost],
    ["signup", signUpPost],
    ["signout", signOutPost],
  ]) {
    const blocked = await handler(crossSiteReq(`https://yazhi.dev/api/circle/${name}`, {}));
    assert.equal(blocked.status, 403, `${name} must reject cross-site Origin with 403`);
    const blockedJson = await blocked.json();
    assert.match(blockedJson.error, /Cross-site/i);
  }

  const signOutOk = await signOutPost(sameOriginReq("https://yazhi.dev/api/circle/signout"));
  assert.equal(signOutOk.status, 200);
  assert.deepEqual(await signOutOk.json(), { signedIn: false });
  assert.equal(signOutOk.headers.get("cache-control"), "no-store");

  const signInValidation = await signInPost(sameOriginReq("https://yazhi.dev/api/circle/signin", {}));
  assert.equal(signInValidation.status, 400);
});

test("console client components never leak secrets or tokens into browser storage", () => {
  const allowedLocalStorageKeys = new Set([
    "yazhi-theme",
    "yazhi-workspace",
    "yazhi-lang",
    "yazhi-sidebar-collapsed",
    "yazhi_profile_avatar",
  ]);
  const files = walkConsoleComponents(join(root, "src/components/console"));
  assert.ok(files.length > 0, "expected console component files");

  for (const file of files) {
    const src = readFileSync(file, "utf8");
    assert.doesNotMatch(src, /sessionStorage|document\.cookie|indexedDB/, `${file} must not use sessionStorage/document.cookie/indexedDB`);

    const lsMatches = src.matchAll(/localStorage\.(?:getItem|setItem|removeItem)\(\s*['"]([^'"]+)['"]/g);
    for (const match of lsMatches) {
      assert.ok(
        allowedLocalStorageKeys.has(match[1]),
        `${file} uses unexpected localStorage key "${match[1]}" (only UI preferences allowed)`
      );
    }
  }
});

test("per-code error copy covers 404, 403, and 503 in English and Tamil on /console/error/[code]", () => {
  assert.ok(existsSync(join(root, "src/app/console/(auth)/error/[code]/page.tsx")));
  const pageSrc = read("src/app/console/(auth)/error/[code]/page.tsx");
  assert.match(pageSrc, /ErrorPage/, "error/[code] route must render ErrorPage");

  const errSrc = read("src/components/console/pages/ErrorPage.tsx");
  for (const code of ["404", "403", "503"]) {
    const block = new RegExp(
      `'${code}':\\s*\\{[\\s\\S]*?code:\\s*'${code}'[\\s\\S]*?titleEn:\\s*'[^']+'[\\s\\S]*?titleTa:\\s*'[^']+'[\\s\\S]*?descEn:\\s*'[^']+'[\\s\\S]*?descTa:\\s*'[^']+'`,
      "m"
    );
    assert.match(errSrc, block, `ErrorPage must define bilingual English + Tamil copy for ${code}`);
  }
});

test("console login lives in (auth) route group and handles 401 without authenticating", () => {
  assert.ok(existsSync(join(root, "src/app/console/(auth)/login/page.tsx")));
  const loginSrc = read("src/components/console/YazhiCanvasLogin.tsx");
  assert.match(loginSrc, /fetch\(['"]\/api\/circle\/signin['"]/);
  assert.match(loginSrc, /res\.status === 401[\s\S]*?return;/);
});
