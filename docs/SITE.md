# yazhi.dev site — 3D world, design, audio, build

One reference for how the site is built. It replaces five July docs (3D architecture, scroll experience, design
system, audio setup, deployment guide), which are summarised in `archives/2026-10-27-docs-digest.md` §4. Brand
assets and rules live in [`../brand-kit/`](../brand-kit).

## 1. The idea

Scrolling is travelling. Page scroll drives a camera through five procedurally generated **tiṇai** landscapes, so
the page content and the world tell one story. The journey order is **pālai → mullai → kuṟiñci → marutam → neytal**
(hardship → waiting → union → cultivation → reunion), and that order is the single source used by the text, the
gallery and the 3D zones (`src/lib/content.ts`, `src/three/materials/zones.ts`).

| Tiṇai | Landscape | Theme hue | Terrain (freq / amplitude) | Feeling |
|---|---|---|---|---|
| Pālai | desert | ochre `#CC6B4A` | 0.08 / 8, sharp dunes | hardship endured |
| Mullai | forest | green `#6B9F2F` | 0.04 / 6, rolling hills | patient growth |
| Kuṟiñci | mountains | violet `#9D7BC7` | 0.045 / 22, peaks with a carved valley | union |
| Marutam | farmland | gold `#C17B3D` | 0.06 / 2, paddy strips | cultivation |
| Neytal | coast | sea blue `#4A9ECC` | 0.03 / 1, slope into water | reunion |

## 2. 3D architecture (`src/three/`)

- **Stack:** React Three Fiber + Drei on Three.js. There are no downloaded models: all geometry is generated at
  runtime from a seeded RNG, so every visit renders the same world.
- **`ThinaiWorld.tsx`** orchestrates the scene. Quality tiers: high (140-segment terrain, all props, AA, DPR 1.5),
  mid (100 segments, DPR 1.0) and low (56 segments, sparse props, no AA). It starts high and downgrades once,
  without flicker, if the frame rate drops below 24 fps.
- **`Terrain.tsx`** builds simplex-noise heightfields per zone, with a valley carved down the camera path.
- **`SangamObjects.tsx`** places instanced cultural props per zone, about 20 draw calls in total instead of 1,000+.
  Props are placed by zone key.
- **`CameraRig.tsx`** + **`useScrollProgress.ts`** map scroll progress to camera Z. Progress is held in a ref, not
  state, so scrolling never re-renders React. Pointer movement adds parallax.
- **`GlyphField.tsx`** draws Indic glyphs as canvas textures in side bands (|x| 24–62), so they frame the reading strip
  and never cover it.
- **Lighting:** one theme-coloured light per zone, plus fog and a gradient sky. DOM theme colours cross-fade over
  ~2 s.
- **Degradation:** `prefers-reduced-motion` and low-end devices get the static or low tier; content never depends
  on WebGL.

## 3. Design tokens

- **Source of truth:** `packages/bubble/styles/tokens.css`, generated into `brand-kit/`. The neutral
  `--hue-*`, `--tone-*` and `--accent-*` names from Bubble UI v1.0 are additive aliases; the landscape
  names stay valid until the component migration. Brand Identity v1.1 is the mark (three
  bubbles, ratio 1.00 : 0.74 : 0.56), solid Cobalt/Cream, and Playfair Display titles.
- **Type:** Playfair Display (titles, with Noto Serif Tamil), Nunito + Baloo Thambi 2 (rounded body, Latin + Tamil), plus a local display font, all
  loaded in `src/app/layout.tsx`. Sizes are fluid with `clamp()`. **Never letter-space Tamil.**
- **Console tokens:** the `/console` shell owns a v3 layer scoped to `.console-root`
  (`packages/bubble/styles/tokens.css`, source `yazhi_console_design_system.md`): a 1280 px canvas, 256/72 px
  rail, 64 px header, 24/16 px gaps and 32/20 px page padding on a 4 px unit, 44 px targets, and the
  6/8/12/16/20/full corner scale. Plus Jakarta Sans + Source Code Pro for Latin, Baloo Thambi 2 for
  Tamil (`--console-leading-tamil` 1.75, never letter-spaced). Light is the default; dark waits for
  its tokens. Nothing leaks into `:root` or `.bubble-root`; no glass, `data-thinai` or `yz-` class.
- **Console locale:** the console formats numbers, percentages and dates through `useConsoleIntl()`
  (`src/lib/console/intl.ts`), keyed to the site locale — `ta` → `ta-IN`, `en` → `en-IN`, `hi` → `hi-IN`
  — so Indian digit grouping holds and a Tamil visitor is not served host-locale dates. Tamil content
  (record titles, bodies, attribute values) is marked with `tamilProps()` so the console's
  `[lang="ta"]` rule supplies Baloo Thambi 2 at 1.75 leading and no letter-spacing. Console UI copy
  stays English: reviewed Tamil lands later with `Bi` and the catalogue, and the i18n test forbids
  Tamil code points in a component until then.
- **Accessibility:** zone colours are checked for contrast against their backgrounds (accent on dark ≈ 10:1); focus
  states are visible; motion respects user settings.
- **Copy rule:** narrative lines must not overstate the models. The July copy ("22+ scripts uniting around one
  model") came from the same source as the "7B" claim (see `archives/2026-10-27-docs-digest.md`).

## 4. Audio (framework only)

A muted-by-default ambient player (`useAmbientMusic`) expects `/public/audio/yazhi-ambient.mp3`: instrumental yazh/pann,
3–5 minutes, looped, −14 LUFS, 128–192 kbps, under 10 MB, lazy-loaded. No audio file has been added yet. Browsers
block autoplay, so the player always starts muted and offers an unmute button.

## 5. Build and run

```bash
npm ci
npm run dev            # http://localhost:3000
npm run build          # production build in .next/
npm run lint
bash scripts/deploy.sh ./build-output   # packages static assets + docs into a folder
```

- No environment variables are needed for the static site. The `/chat`, `/api/*` and Circle sign-in routes need
  their own server-side configuration.
- CI (`.github/workflows/build-and-deploy.yml`) builds on every change, packages on `main`, and runs a Lighthouse
  audit on proposed changes. It does not publish anywhere; its "deploy" job only prepares a package.
- **Publishing is Cloudflare**, via `.github/workflows/deploy-cloudflare-pages.yml` (push to `main` or manual
  dispatch), modeled on open-sangam's workflow. The app is not static-exportable — `src/app/api/*` routes are
  `runtime = "nodejs"` / `force-dynamic` — so it deploys through the OpenNext Cloudflare adapter
  (`@opennextjs/cloudflare` + `open-next.config.ts` + `wrangler.jsonc`): `npm run build:cloudflare` produces
  `.open-next/worker.js` + `.open-next/assets`, and Wrangler deploys the `yazhi-dev` Worker on the Cloudflare
  edge. Preview locally with `npm run preview:cloudflare` (`wrangler dev`).
- **Required repo secrets** (not in git; add before the first deploy — `gh secret list -R yazhi-lem/yazhi-dev`
  starts empty, and secret values cannot be copied between repos via `gh`):
  `CLOUDFLARE_API_TOKEN` (or legacy `CLOUDFLARE_TOKEN`) and `CLOUDFLARE_ACCOUNT_ID` — same names as
  open-sangam's, for a token with Workers/Pages deploy permissions in the same Cloudflare account.
  The workflow fails with a clear message if either is missing. Human follow-up: add the two secrets, then
  run the workflow once (Actions → Deploy to Cloudflare → Run workflow) and attach the `yazhi-dev` Worker
  (or a Pages project / custom domain) to `yazhi.dev` in the Cloudflare dashboard.
- **Home experience:** `/` is two scroll stages over a deep-ocean background whose motion is computed in Blood (`blood/ocean/ocean.blood`, compiled to `public/ocean/ocean.wasm`; rebuild with `bash scripts/build-ocean-blood.sh`). The wasm runs in a Blob worker and paints a small RGBA frame — domain-warped fBm current, drifting metaballs, caustics and light shafts, coloured from the `--ocean-*` / `--neytal` tokens — which the main thread upscales (`src/components/home/ocean.ts`). **Intro** types the Puranaanooru 192 line `யாதும் ஊரே யாவரும் கேளிர்` akshara by akshara over three fluid marks (`FluidMarks`: morphing blobs with faces/emotions) and a scroll cue. **Chat** (`#chat`) has the marks type Tamil turns and emotes, with a long pill composer (`src/lib/home-intro.ts` holds the Tamil copy). Replies come from the Yazhi Harness (`src/lib/chat/yazhi-harness.ts`) via Sarvam AI (`src/lib/chat/sarvam.ts`, `POST /api/yazhi/chat`); the strong Tamil system instructions stay server-side. Reduced motion paints one still ocean frame and skips typing; a missing/failed wasm falls back to the CSS ocean gradient on `.home-experience`.
- **Vercel is no longer the target.** The old Vercel GitHub status context failed with "Cannot deploy from a
  private GitHub organization repository on the Hobby plan"; that check comes from the Vercel GitHub app, not
  from this repo's workflows, so a human must disconnect/uninstall Vercel's GitHub app for `yazhi-lem/yazhi-dev`
  (or upgrade the Vercel plan) to clear it. Geo headers: `/api/geo` now reads Cloudflare `cf-ipcity` /
  `cf-ipcountry` / `cf-region` first, keeping `x-vercel-ip-*` only as a fallback.
- Next.js 16 has breaking changes from earlier versions. Read `node_modules/next/dist/docs/` before changing
  routing or config (`AGENTS.md`).
