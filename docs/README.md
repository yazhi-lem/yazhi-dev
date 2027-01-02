# docs/

Status: current · Owner: Vajra (site/docs) · Verified: 2026-11-21 against `main`

Documentation index for yazhi.dev. Product overview and contribution rules are
in [`../README.md`](../README.md) and [`../CONTRIBUTING.md`](../CONTRIBUTING.md);
repo-local skills are in [`../skills/README.md`](../skills/README.md).

## Core docs

| Document | Covers |
|---|---|
| [`SITE.md`](SITE.md) | 3D world, design tokens, audio, build |
| [`APP.md`](APP.md) | `/app` Bubble UI host |
| [`API.md`](API.md) | Yazhi API v1 contract |
| [`factory-board.md`](factory-board.md) | Factory board spec |
| [`YAZHI_ZERO.md`](YAZHI_ZERO.md) | Yazhi Zero product face: waitlist, on-premise consent and privacy screens, API boundary (draft) |
## Community records

| Document | Covers |
|---|---|
| [`community/MODERATION_ROTA.md`](community/MODERATION_ROTA.md) | Moderation rota |
| [`community/PRD-DEVELOPER-COMMUNITY.md`](community/PRD-DEVELOPER-COMMUNITY.md) | Community PRD |
## Content drafts

| Document | Covers |
|---|---|
| [`content/home-ta.md`](content/home-ta.md) | Tamil home page copy (draft for review; not live on the site) |

## Reference and generated material

| Path | Covers |
|---|---|
| [`assets/`](assets/README.md) | Screenshots and illustrations used by the docs (not served by the site) |
| [`i18n/`](i18n/README.md) | The generated catalogue skeleton and the Hindi review workflow |
| [`../brand-kit/`](../brand-kit/README.md) | Canonical brand kit: logos, specimen and the Brand Identity System PDF |
| [`../packages/bubble/`](../packages/bubble/README.md) | The Bubble UI: M3 tokens and the `bub-` component set, plus the data a bubble is made of |

Retired or unreviewed evidence was removed; git history keeps it.

## Rules

- One H1; a `Status:`/`Owner:`/`Verified:` header on new or rewritten docs.
- Add a row here in the same change as a new doc.
- Mark drafts as drafts; never present unreviewed Tamil/Hindi text as final.
- Put doc-only images in `assets/`; copy to `public/` only when the site serves them.
