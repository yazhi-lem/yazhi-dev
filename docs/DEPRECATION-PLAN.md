# `yazhi-dev` Deprecation & Reduction Plan

Status: draft · Owner: Vajra · Verified: 2026-12-27 against `main`

Phased plan to prune unreferenced legacy modules, consolidate superseded routes, and reduce bundle/maintenance overhead in `yazhi-dev` before continuing new feature work. **No code is deleted by this document**; each tier ships as its own reviewable PR.

---

## Tier 1 — Immediate Safe Prune (0 Imports in `src/`)

These modules are leftover from the retired multi-section 3D landing page (replaced by `AwakeningCountdown` on `/`) and have **zero imports** from any active route:

| Target | Contents | Impact |
|---|---|---|
| `src/components/sections/` | `Adhan.tsx`, `Community.tsx`, `Guardian.tsx`, `Sangam.tsx`, `Thinai.tsx`, `Yazhi.tsx` | Safe delete; no active route imports them |
| `src/components/hero/` | `Hero.tsx`, `ThinaiIntro.tsx` | Safe delete; no active route imports them |
| `src/components/providers/World.tsx` + `src/three/` | `ThinaiWorld.tsx`, `CameraRig.tsx`, `Terrain.tsx`, `Squirrels.tsx`, `SangamObjects.tsx`, `GlyphField.tsx`, hooks & materials | Safe delete; removes WebGL/Three.js bundle weight (`three`, `@react-three/fiber`, `@react-three/drei`, `simplex-noise`) once confirmed unused elsewhere |
| `src/components/nav/ThinaiRail.tsx` | Fixed left landscape rail | Safe delete; `0` imports |
| `src/components/footer/Footer.tsx` | Old landing page footer | Safe delete; `0` imports |
| `src/components/ui/WhatsAppButton.tsx` | Old floating WhatsApp button | Safe delete; `0` imports |

Before removing `three`, `@react-three/fiber`, `@react-three/drei`, `simplex-noise`, `gsap`, or `lenis` from `package.json`, verify with `rg` that `src/components/console/` and `packages/bubble/` do not import them.

---

## Tier 2 — Candidate Routes to Retire or Consolidate (Needs Decision)

| Route(s) | Current Role | Recommendation |
|---|---|---|
| `/onboarding`, `/profile/edit`, `/profile/[id]` | LocalStorage-only MVP signup & profile | Retire or redirect once Circle onboarding (`/console/onboarding/*`) is live; `/onboarding?track=developer` is still the Phase 0 developer entry point |
| `/console/api-keys`, `/console/audit-log` | Legacy alias/redirect pages for `/console/keys` and `/console/audit` | Move to `next.config.ts` `redirects()` (matching `/bubble/*`) and delete the extra `page.tsx` files |
| `/app`, `/chat`, `/workspaces`, `/guru`, `/kadai`, `/kural`, `/nyaya` | Older Bubble runner (`/app`), streaming chat (`/chat`), and 4 standalone product workspaces | Keep only active product surfaces; retire `/app` or `/workspaces` if superseded by `/console` + dedicated app links |
| `/bubble` | Live `@yazhi/bubble` design-system gallery | Keep as developer reference or link only from `/console/docs` |

---

## Tier 3 — Core Surfaces to Keep

- **Public site**: `/`, `/about`, `/services`, `/contact`, `/privacy`, `/repos` (+ `/community` once resumed)
- **Yazhi Console**: `/console` and its 12 main routes + 7 `(auth)` routes
- **API routes**: All 23 typed BFF/contract routes under `src/app/api/`

---

## Execution Sequence

1. **PR 1 — Dead Code & Dependency Prune (Tier 1)**:
   - Delete `src/components/sections/`, `src/components/hero/`, `src/components/providers/World.tsx`, `src/three/`, `ThinaiRail.tsx`, `Footer.tsx`, `WhatsAppButton.tsx`.
   - Prune any now-unused packages (`three`, `@react-three/fiber`, `@react-three/drei`, `simplex-noise`, etc.) and clean up orphaned `site.*` i18n keys if no longer referenced.
   - Gate: `tsc --noEmit`, `npm run lint`, `npm run i18n:check`, all 8 test suites, and `npm run build`.
2. **PR 2 — Route Consolidation (Tier 2)**:
   - Retire/redirect the routes marked for removal from Tier 2.
   - Gate: same full check + route smoke check.
3. **PR 3 — Resume `/community`**:
   - Rebase `feat/community-page` onto the cleaned `main` and open the PR.
