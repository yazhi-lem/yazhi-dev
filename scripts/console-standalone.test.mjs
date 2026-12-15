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

test("console BFF routes exist and enforce sameOrigin + bounded bodies on POST", () => {
  for (const rel of [
    "src/app/api/console/health/route.ts",
    "src/app/api/console/overview/route.ts",
    "src/app/api/console/keys/route.ts",
    "src/app/api/console/catalog/route.ts",
    "src/app/api/console/playground/run/route.ts",
  ]) {
    assert.ok(existsSync(join(root, rel)), `missing ${rel}`);
  }
  const pg = read("src/app/api/console/playground/run/route.ts");
  assert.match(pg, /sameOrigin\(req\)/, "POST /api/console/playground/run checks sameOrigin");
  assert.match(pg, /readBoundedBody\(req/, "POST /api/console/playground/run bounds body size");
});
