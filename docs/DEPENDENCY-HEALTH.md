# Dependency health

Status: current · Owner: Vajra · Verified: 2026-11-30 against `main` @ `9a00a58`

CI runs `npm audit --omit=dev --audit-level=high` as an **advisory** step in
[`../.github/workflows/build-and-deploy.yml`](../.github/workflows/build-and-deploy.yml).
This page records what is open, what the patched version is, and why the gate
is not blocking yet. Update it in the same change that lands a bump.

Measure it yourself:

```bash
npm audit --omit=dev --audit-level=high   # what ships
npm audit                                 # includes the dev toolchain
npm audit fix --dry-run                   # what a safe bump would change
```

## Production dependencies (`npm audit --omit=dev`)

| Package | Severity | Installed | Patched | Notes |
|---|---|---|---|---|
| `next` | critical | 16.2.4 | **16.4.6** | Advisory range `9.3.4-canary.0 – 16.4.4`: middleware/proxy bypass, SSRF in rewrites, RCE in the image optimizer and `next/og`, cache poisoning, unbounded Server Action payloads. `npm audit fix` without `--force` will not cross the `"16.2.4"` pin in `package.json`. |
| `sharp` | high | 0.34.5 (via `next`) | 0.35.5 | libvips, libheif and librsvg CVEs. Ships with `next@16.4.6`; no separate pin needed. |
| `postcss` | high | 8.5.14 (via `next`) | 8.5.23 | XSS in stringify output, arbitrary `.map` read via `sourceMappingURL`. Ships with `next@16.4.6`. |
| `source-map-js` | high | 1.2.1 | 1.2.2 | Event-loop DoS through indexed source-map section offsets. |
| `nanoid` | high | 3.3.12 | 3.3.18 | Non-secure generators loop forever on a negative or zero size. |
| `cross-spawn` | critical | 7.0.6 | 7.1.0 | Reached through the build/test chain; patch is semver-compatible. |
| `fflate` | moderate | 0.6.x (nested) | 0.6.11 | Infinite loop parsing a malformed ZIP64 archive. |
| `baseline-browser-mapping` | moderate | 2.10.27 | 2.11.0 | Process termination on invalid input. |

## Dev toolchain (`npm audit`, dev only)

| Package | Severity | Patched |
|---|---|---|
| `@typescript-eslint/*`, `typescript-eslint` | moderate | 8.73.0 |
| `brace-expansion` | high | 1.1.21 |
| `browserslist` | high | 4.28.7 |
| `js-yaml` | high | 4.3.2 |
| `zod` | high | 4.6.6 |
| `minimatch` | moderate | 11.0.11 |
| `@babel/core` | low | 7.29.6 |

`npm audit fix` (no `--force`) resolves the whole dev table and the
semver-compatible production rows — 45 packages changed on the 2026-11-30
run. It cannot touch `next`, `sharp` or `postcss`: those sit inside the
`next` dependency and need the `16.4.6` bump.

## Recommended order

1. **`next` 16.2.4 → 16.4.6.** One change, one PR: bump `package.json`, run
   `npm ci && npm run build`, click through `/`, `/app`, `/chat` and a
   workspace route at 390 px and desktop, and confirm the route table in the
   build output still lists every route. This clears the critical row and both
   `sharp`/`postcss` rows.
2. **`npm audit fix`** for the rest, reviewed as a lockfile-only diff.
3. **Then flip the gate.** Delete `continue-on-error` from the
   *Dependency audit (advisory)* step so a new high advisory turns CI red.

Do not add `npm audit fix --force` to CI: it will happily cross a major and
break the site build.

## Known gap

There is no `.github/dependabot.yml`. Until there is, a new advisory is only
noticed when someone runs the command above or reads the job summary. A
Dependabot config for `npm` (weekly, grouped by `next` / `@typescript-eslint`)
plus `github-actions` is the cheapest fix; it is deliberately not added here
because opening bot PRs against this repo is a maintainer decision.
