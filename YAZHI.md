# YAZHI.md — yazhi-dev

Status: current · Owner: Vajra · Verified: 2027-01-02 against `main`
Scope: The yazhi.dev public site and Indian developer community space, including the 3D Sangam world and the shared Bubble UI packages. This file is the identity and entry point; details are fragmented under `.yazhi/dev/` and linked from there.

## Vision

yazhi.dev is the public home of Yazhi's sovereign Tamil AI work and a welcoming Indian developer community — clear, Tamil-first and built in the open.

## Mission

- Present Yazhi's products, repos and community with a restrained, Tamil-first design system and an accessible 3D Sangam world.
- Keep `/chat` and all API calls flowing through `yazhi-api`; the browser never holds a provider key.
- Publish docs, contributor guides and community onboarding with native-reviewed Tamil and honest status.

## Ownership

| Role | Who / where | Owns |
|---|---|---|
| Federal lead | Dev Spaces federal lead named in Linear | Product outcome, priorities, final goal, scope-change approval |
| Repo owner / reviewer | Vajra (repo owner per AGENTS.md) and site maintainers | Harness, CI gates, security-sensitive and contract review |
| Contributors | Pulavars, agents and community contributors | Small focused PRs under `.yazhi/dev/pr-contract.md` |
| Shared workflow | [`yazhi-skills`](https://github.com/yazhi-lem/yazhi-skills) maintainers | Portable skills; link, never copy |
| Consumers / producers | `yazhi-api` (HTTP `/chat` contract consumer); public site users; shared `yazhi-skills` | Contract merge order via `org-cross-repo-change` |

## Contribution

Chain: `AGENTS.md` → `YAZHI.md` → [`.yazhi/README.md`](./.yazhi/README.md) → `.yazhi/dev/`. Do not restate the rules here; follow the fragment that owns the question:

- [`.yazhi/dev/pr-contract.md`](./.yazhi/dev/pr-contract.md) — clean focused PR contract (shared pattern)
- [`.yazhi/dev/skills.md`](./.yazhi/dev/skills.md) — shared `yazhi-skills` workflow (shared pattern)
- [`.yazhi/dev/rules.md`](./.yazhi/dev/rules.md) — repo-specific hard rules
- [`.yazhi/dev/gate.md`](./.yazhi/dev/gate.md) — exact commands and proof
- [`.yazhi/dev/map.md`](./.yazhi/dev/map.md) — repo map, read order and cross-repo contracts
- [`.yazhi/dev/languages.md`](./.yazhi/dev/languages.md) — language policy: C, Rust, Blood (optional) (shared pattern)
- [`.yazhi/dev/autonomy.md`](./.yazhi/dev/autonomy.md) — atomic autonomous growth rules (shared pattern)

Repo-specific rules and commands live in [`.yazhi/dev/rules.md`](./.yazhi/dev/rules.md) and [`.yazhi/dev/gate.md`](./.yazhi/dev/gate.md).

## Final goals

1. Be the public home and Indian developer community space for Yazhi: Tamil-first site, docs and contributor onboarding.
2. Ship one accessible design system and the 3D Sangam world on phone and desktop, with `/chat` exclusively through `yazhi-api`.
3. Publish Tamil and English content with native review, no client-side provider keys, and active good-first issues.

## `.yazhi`

Entry map: [`.yazhi/README.md`](./.yazhi/README.md) · layout standard: [`.yazhi/dev/standard.md`](./.yazhi/dev/standard.md).

## Rules for this file

- `Status` / `Verified` lines are the freshness contract; update them on every PR that changes an invariant, a store, or a gate.
- Vision, ownership and final goals are owned by the federal lead; changes need their review.
- No secrets, prompts, corpus text, or personal data.
