# Map and read order — yazhi-dev

Status: current · Verified: 2027-01-02 against `main`

## Read order

1. [`YAZHI.md`](../../YAZHI.md) — identity, ownership and final goals.
2. [`.yazhi/README.md`](../README.md) — index of `.yazhi/dev/` fragments and skills.
3. [`CONTRIBUTING.md`](../../CONTRIBUTING.md) — repo index, local setup, review rules.
4. [`README.md`](../../README.md) and [`docs/SITE.md`](../../docs/SITE.md) — routes, stack, `/chat` contract, 3D world and tokens.
5. [`docs/README.md`](../../docs/README.md) — full doc index.
6. [`brand-kit/README.md`](../../brand-kit/README.md) — canonical mark, palette, type.

## Repo map

| Path | Owns |
|---|---|
| `src/app/` | App Router routes: `/`, `/about`, `/services`, `/contact`, `/privacy`, `/onboarding`, `/profile`, `/chat`, `/app`, `/bubble`, `/repos`, workspaces |
| `src/components/` | Sections, app shell, chat, Mission Control, Bubble host, workspace UI |
| `src/lib/` | Content, i18n, users, chat backend, Circle session, typed API kernel, route helpers |
| `src/three/` | Sangam 3D world: scenes, materials, hooks |
| `src/styles/` | Global CSS and design tokens |
| `packages/` | Shared `@yazhi/bubble`, `@yazhi/i18n`, `@yazhi/workspace` |
| `apps/` | Product workspaces: Guru, Nyaya, Kural, Kadai |
| `brand-kit/` | Canonical logos, palette, type, Brand Identity System |
| `docs/` | Site, API, community, i18n, and team docs |

## Cross-repo

- Consumes: `yazhi-api` HTTP shim OpenAI-compatible `/chat` endpoint; brand kit and Bubble packages held in-repo.
- Produced for: public site visitors and the Indian developer community; shared `yazhi-skills`.
- Shared skills: `yazhi-skills` (portable) — link, do not copy.
