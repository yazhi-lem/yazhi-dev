# Bharat Builders — a community of sovereign builders, every Indian language

**Status:** Draft for review. Proposed owner: Supriya Padmashini K (O4, a community of builders), with Deepika (O1, yazhi-api) and Valavan K (the engineering and editorial gate). Confirm owners in Linear before assigning work.
**Date:** 16 December 2026
**Builds on:** [`PROPOSAL-YAZHI-DEV-V3.md`](PROPOSAL-YAZHI-DEV-V3.md) (members, bubbles, reviews, Spaces) and [`PRD-DEVELOPER-COMMUNITY.md`](PRD-DEVELOPER-COMMUNITY.md).

> The working name "Bharat Builders" is a placeholder. Choose the name with the community.
> Tamil and Hindi strings on `/hub` are drafts until a native speaker reviews them.
> The same rule applies to every language name in `src/lib/community/languages.ts`.

---

## 1. The idea in one paragraph

Yazhi began with Tamil. The tools it is built on work for any Indian language: Adhan, the Yazhi API, Circle accounts, the `yazhi.bubble` manifest, the registry and the Bubble UI. The community's job is to bring in developers who speak each of India's languages. They build **bubbles** (small agents and tools) for their own language on Yazhi infrastructure, then publish them through a review to the people who need them. Each new language brings builders, users and reviewed conversations. Those conversations feed back into Adhan (see the flywheel in the Aram harness §5).

## 2. What already exists, and what this change adds

| Piece | State | Where |
|---|---|---|
| Circle sign-in (httpOnly cookies, gRPC) | Built; yazhi-api side on a branch | `/api/circle/*`, `src/lib/circle/` |
| Manifest v1 with `languages` (BCP-47), `domain`, `forkedFrom` | Built | `packages/bubble/src/lib/manifest.ts` |
| Registry API: publish, browse, review, withdraw | Built (local store; gRPC port to yazhi-api `YazhiBubbles`) | `/api/bubbles*`, `docs/API.md` |
| Bubble UI host and tray | Removed from `main` (`bdb8394`); a bubble cannot be opened from the site today | — |
| **Builder hub**: browse published bubbles by language and search | **New in this change** | `/hub`, `src/lib/community/` |
| **Language list**: the 22 languages of the Eighth Schedule, plus English | **New in this change** | `src/lib/community/languages.ts` |
| Builder profiles, review queue UI, Spaces | Not built | v3 Phases B and C |

## 3. The builder's path

1. **Find:** `/hub`. See what exists in their language, or see that nothing exists yet.
2. **Join:** Circle account (18+), then Discord for conversation.
3. **Build:** write a `yazhi.bubble/v1` manifest. Use `/bubble` for UI and `POST /api/manifest/validate` to check it.
4. **Publish:** `POST /api/bubbles`. The version enters `in_review`.
5. **Review:** a maintainer approves it. The maintainer is never the bubble's author; the store enforces this.
6. **Listed:** the bubble appears on `/hub`. Opening it from the site waits for a bubble host route; `/app` was removed from `main`.
7. **Grow:** forks record `forkedFrom`. Language Spaces (v3 Phase C) group the builders who work on one language.

## 4. Language circles: how a language gets started

The hub lists all 23 languages from day one. An empty language is an invitation, not an error. A language becomes **active** when it has:

- a **language steward**: a native speaker who reviews user-visible copy in that language (the same gate Tamil has today);
- **two reviewed bubbles** published on `/hub`;
- a **Space** or Discord channel for its builders.

Proposed order: Tamil (active) → Telugu (already in the tray filter and the roadmap) → Kannada, Malayalam, Hindi → the rest, as stewards come forward. The order is a proposal; the owner sets it.

## 5. Rules that do not bend (Aram harness)

- **Sovereign runtimes only.** A bubble runs on Adhan through yazhi-api, or on the user's device. The server allow-lists models, and a manifest cannot name a foreign one.
- **Every claim has a source.** Bubbles that answer factual questions keep the Five-Posture kernel on, and review checks that they cite a source or say they do not know.
- **Children first.** Builders are 18+. No bubble targets children outside the Yazh family flow.
- **Native review** of user-visible text in every language, not only Tamil.
- **No caste content** in any language.
- **Ship what we said.** The hub shows an unreachable registry as unreachable, not as empty.

## 6. Measures (proposed; there is no baseline yet)

| Measure | Why |
|---|---|
| Languages with at least one published bubble | breadth: the core claim |
| Languages with a named steward | whether reviews can happen at all |
| Median days from publish to review | the funnel leaked here before (see the PR triage of 2026-11-09) |
| Opens per listed bubble (once a host route exists again) | whether listed bubbles get used |

## 7. Open decisions

1. The programme's name (the community should choose it).
2. Stewards for Telugu, Kannada, Malayalam and Hindi: who, and how they are recognised.
3. Should `/hub` show unsigned bubbles while `YAZHI_REGISTRY_SECRET` is unset in production? Today it shows them and labels them "Unsigned".
4. Who maintains the registry: `YAZHI_MAINTAINERS` today, and the IAM role `community.maintainer` once yazhi-api has it.
5. Does each language circle get a free yazhi-api quota? (Same open question as v3 §11.5.)
