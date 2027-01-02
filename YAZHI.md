# YAZHI.md — yazhi-dev

Status: current · Owner: Vajra · Verified: 2027-01-02 against `main`
Scope: The yazhi.dev public site and Indian developer community space, including the 3D Sangam world and the shared Bubble UI packages. This file is the standard identity file; the harness lives in `AGENTS.md`, the detail in `.yazhi/` and `docs/`. This file links, never restates.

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
| Repo owner / reviewer | Vajra (repo owner per `AGENTS.md`) and site maintainers | Harness, CI gates, security-sensitive and contract review |
| Contributors | Pulavars, agents and community contributors | Small focused PRs under `AGENTS.md` |
| Shared workflow | [`yazhi-skills`](https://github.com/yazhi-lem/yazhi-skills) maintainers | Portable skills; link, never copy |
| Consumers / producers | `yazhi-api` (HTTP `/chat` contract consumer); public site users; shared `yazhi-skills` | Contract merge order via `org-cross-repo-change` |

## Contribution

Follow the read order below, then the **Clean focused PR contract** in `AGENTS.md`: one outcome per PR, one branch/worktree from `origin/main`, typical ≤300 changed lines (split at ~400), evidence command + result in the PR body, named-owner review within 48 hours, honest gaps.

Use the shared [`yazhi-skills`](https://github.com/yazhi-lem/yazhi-skills) workflow by name: `yazhi-code-orient`, `yazhi-code-frame`, `yazhi-code-design`, `yazhi-code-implement`, `yazhi-code-test`, `yazhi-code-standards`, `yazhi-git`, `yazhi-git-commit`, `yazhi-git-pr`, `yazhi-code-handoff`, `org-healthy-code`, `org-impactful-change`, `org-cross-repo-change`, `yazhi-review`, `tamil-review`, `secure-code-review`. Link them; do not copy their text into this repo.

Strict TypeScript, App Router thin routes, one design system (`@yazhi/bubble` and tokens), accessibility as a gate including 390 px checks, no Tamil letter-spacing, `/chat` only through `yazhi-api`, no secrets in repo/client, every AI-written line human-reviewed; read Next.js 16 docs in `node_modules/next/dist/docs/` before editing.

## Final goals

1. Be the public home and Indian developer community space for Yazhi: Tamil-first site, docs and contributor onboarding.
2. Ship one accessible design system and the 3D Sangam world on phone and desktop, with `/chat` exclusively through `yazhi-api`.
3. Publish Tamil and English content with native review, no client-side provider keys, and active good-first issues.

## Read order

1. [`YAZHI.md`](./YAZHI.md) (this file) — identity, ownership and structure.
2. [`AGENTS.md`](./AGENTS.md) — harness, hard rules, gate and clean focused PR contract.
3. [`.yazhi/README.md`](./.yazhi/README.md) — repo-specific agent map.
4. [`.yazhi/STRUCTURE.md`](./.yazhi/STRUCTURE.md) — the `.yazhi/` layout standard.
5. [`docs/README.md`](./docs/README.md) — doc index; product overview lives in [`README.md`](./README.md).
6. [`CONTRIBUTING.md`](./CONTRIBUTING.md) — repo index, local setup and review rules.

## Structure (`.yazhi/` layout)

| Path | Owns |
|---|---|
| `YAZHI.md` | This identity file: vision, mission, ownership, contribution, final goals, structure |
| `AGENTS.md` | Harness summary: read order, hard rules, repo map, gate, clean focused PR contract |
| `CLAUDE.md` | One line: `@AGENTS.md` |
| `.pi/skills -> ../.yazhi/skills` | Pi project discovery symlink (committed) |
| `.yazhi/README.md` | This repo's internal agent map and doc table |
| `.yazhi/STRUCTURE.md` | The `.yazhi/` layout standard, skill contract and harness |
| `.yazhi/skills/README.md` | Skill index, reading order and maintenance rules |
| `.yazhi/skills/<name>/SKILL.md` | One repo-specific procedure per directory (when present) |
| `docs/README.md` | Current doc index; retired plans live in `archives/` |
| `README.md` | Product overview, install and quick start |

## Skills

No repo-local `.yazhi/skills/<name>/SKILL.md` procedures exist yet. Use the shared [`yazhi-skills`](https://github.com/yazhi-lem/yazhi-skills) catalogue; add a repo-local skill only when the knowledge is specific to this tree and not already owned by `yazhi-skills` (contract in `.yazhi/STRUCTURE.md` §3).

## Cross-repo

- Consumes: `yazhi-api` HTTP shim OpenAI-compatible `/chat` endpoint; brand kit and Bubble packages held in-repo.
- Produced for: public site visitors and the Indian developer community; shared `yazhi-skills`.
- Shared skills: `yazhi-skills` (portable) — link, do not copy.

## Rules for this file

- `Status` / `Verified` lines are the freshness contract; update them on every PR that changes an invariant, a store, or a gate.
- Specific beats generic: name the real module, test, and command.
- No secrets, prompts, corpus text, or personal data. Link details; do not restate `AGENTS.md`.
