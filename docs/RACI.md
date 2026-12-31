# RACI — yazhi-dev

Status: draft for review · Owner: @valav-lem · Verified: 2026-12-23 against `main` @ `66c9c9f`
Scope: who is Responsible, Accountable, Consulted and Informed for each area of
`yazhi-dev`, the yazhi.dev site. This repository has no `CODEOWNERS` file and no
earlier ownership record, so most rows are **proposed** from pull request and
commit history and need @valav-lem's confirmation. Open questions are listed in
[Open ownership clarifications](#7-open-ownership-clarifications).

The matching page for the API is `docs/RACI.md` in `yazhi-lem/yazhi-api`.

---

## 1. Legend

| Letter | Meaning | Rule |
|---|---|---|
| **R** | Responsible | Does the work: writes the code, runs the check, prepares the change. |
| **A** | Accountable | Owns the outcome and signs it off. **Exactly one A per row.** |
| **C** | Consulted | Asked before the decision or change; gives input both ways. |
| **I** | Informed | Told after the decision or change; no action needed. |

Standing rules that apply to every row:

- **One Accountable owner per area.**
- **Every pull request is assigned to @valav-lem** for review. Reviews are shared
  across the team by expertise; @valav-lem is the final approver on security and
  merges.
- **Nobody pushes directly to `main`.** Every change lands through a reviewed
  pull request.
- **One language at a time.** Screens show a single active language with a
  toggle, local language first, and follow the Yazhi Bubble design system.

---

## 2. People and handles

Handles below are verified from this repository's collaborator list, GitHub's
commit-to-account links, and pull request authors. A name with no verified
handle is listed by name only.

| Person | GitHub handle | How the handle was verified | Role in this repository |
|---|---|---|---|
| Valavan K | @valav-lem | Admin collaborator; commit and PR author | Founder and code architect; final approver on security and merges. Author of most recent site, Bridge, Guru/Nyaya and CI changes. |
| Vijaya Durga K | @vizi-lem | Admin collaborator; commit and PR author | Operations co-founder and Chief Design Officer. Built most of the Console screens (#68–#96). Design and product focus, light engineering load. |
| Parthiban | @ParthibanS2810 | Collaborator; GitHub links the "Parthiban S" and "Spidy - 616" commits to this account | Ported the Console UI to `/console/*` and added the `/api/console/*` BFF routes (#99, #100); landing page work. Shares Capitol and Kadai with Prasanna. |
| Jai Prakash | @Tyson-444 | Collaborator; GitHub links the "Jai Prakash K" commit to this account | Bubble UI for Guru, Nyaya and Kural (#67). Guru product side, light engineering load. |
| Deepika | @Deepika1224-tech | Collaborator; no commits or PRs here | Owns Circle and the database on yazhi-api; consulted on Circle sessions used by this site. |
| — | @parottaaah | Collaborator; no commits or PRs here | Agents stream owner on yazhi-api; consulted on agent tools and chat. |
| — | @moonknight1025 | Collaborator; no commits or PRs here | Domains owner on yazhi-api; consulted on Nyaya and Guru content served by the API. |
| Preethi | @PREETHI2107 and @VPookieee | Both are collaborators; neither has commits or PRs here | Leads the Avai app launch; Tamil review. Which handle to use is **TBD / confirm**. |
| Prasanna | TBD / confirm | @pinkmanx7 is a collaborator here; GitHub does not tie it to Prasanna. | Shares Capitol and Kadai with Parthiban. |
| Supriya | see clarifications | The moderation rota names "Supriya Padmashini K" as its owner. | Nyaya product owner in the December task sheet. Whether this is @moonknight1025 is **TBD / confirm**. |
| Vijaya Kumar | TBD / confirm | No GitHub account is tied to this name here. | December task sheet places Yazhi Console and Apex in this person's section. |

---

## 3. RACI matrix — yazhi-dev

### 3.1 Architecture, security and merges

| Area (paths) | R | A | C | I | Source |
|---|---|---|---|---|---|
| Site architecture and shared libraries (`src/lib/`, `src/app/layout.tsx`, `next.config.ts`) | Area author | @valav-lem | @vizi-lem | Team | Proposed, from commit history |
| Security: server-only secrets, sessions, CSRF (`src/lib/circle/`, `src/lib/console/`) | Area author | @valav-lem | @Deepika1224-tech | Team | Proposed; `docs/team/BOUNDARIES-20261109.md` (server-only rule) |
| Final merge to `main` | PR author prepares; reviewers review | @valav-lem | Area reviewers | Team | Standing rule |

### 3.2 Design system, UI and UX

| Area (paths) | R | A | C | I | Source |
|---|---|---|---|---|---|
| Yazhi Bubble design system and tokens (`packages/bubble/`, `brand-kit/`) | @vizi-lem | @vizi-lem | @valav-lem | Team | Proposed; design ownership |
| Bubble UI host (`src/app/app/`, `src/components/app/`, `docs/APP.md`) | @vizi-lem | @vizi-lem | @Tyson-444 | Team | Proposed |
| One language at a time, locales and catalogues (`packages/i18n/`, `src/lib/i18n.tsx`) | Area author | @vizi-lem | @PREETHI2107 (Tamil review) | Team | Proposed |
| Accessibility | Area author | @vizi-lem | @valav-lem | Team | Proposed; Console accessibility work by @vizi-lem (#92) |
| Tamil and Telugu copy review for user-facing text | Native reviewer | @PREETHI2107 | Area author | Team | `CONTRIBUTING.md` (native-speaker review); yazhi-api Tamil stream |

### 3.3 Public site and content

| Area (paths) | R | A | C | I | Source |
|---|---|---|---|---|---|
| Public site, landing and 3D world (`src/app/page.tsx`, `src/three/`, `docs/SITE.md`) | @ParthibanS2810 | @valav-lem | @vizi-lem | Team | Proposed, from landing PRs by @ParthibanS2810 |
| Static pages: about, services, contact, privacy, repos (`src/app/`) | Area author | @valav-lem | @vizi-lem | Team | Proposed |
| Documentation and content (`docs/`, `README.md`) | Doc author | @valav-lem | Area owner | Team | `docs/README.md` rules |

### 3.4 Console, Bridge and product workspaces

| Area (paths) | R | A | C | I | Source |
|---|---|---|---|---|---|
| Yazhi Console screens (`src/app/console/`) | @vizi-lem | @vizi-lem | @ParthibanS2810 | Team | Proposed, from Console PRs #68–#96 and #99 |
| Console BFF routes (`src/app/api/console/*`, `src/lib/console/`) | @ParthibanS2810 | @valav-lem | @vizi-lem, @Deepika1224-tech | Team | Proposed, from #100; security-sensitive server routes |
| Yazhi Bridge chat client (`src/app/chat/`, `src/app/api/chat/`, `src/lib/chat/`) | @valav-lem | @valav-lem | @parottaaah | Team | Proposed, from #101 |
| Agent tools over MCP (`src/lib/agent-tools/`) | @valav-lem | @valav-lem | @parottaaah | Team | Proposed, from #102 |
| Circle sign-in on the site (`src/app/api/circle/*`, `src/lib/circle/`, onboarding, profile) | @valav-lem | @valav-lem | @Deepika1224-tech | Team | Proposed, from #114 |
| Guru workspace (`apps/guru/`, `src/app/(workspaces)/guru/`) | Heavy engineering support | @Tyson-444 | @moonknight1025 (education KB) | Team | December task sheet (Guru product side, light load) |
| Nyaya workspace (`apps/nyaya/`, `src/app/(workspaces)/nyaya/`) | Heavy engineering support | Supriya (handle TBD) | @moonknight1025 (legal domain) | Team | December task sheet (Nyaya owner) — see §7 |
| Kadai and Kural workspaces (`apps/kadai/`, `apps/kural/`) | Parthiban and Prasanna (Kadai) | @valav-lem (interim) | @vizi-lem | Team | December task sheet — see §7 |
| App registry (`apps/registry.ts`, `apps/meta.ts`) | Area author | @valav-lem | @Tyson-444 | Team | Proposed |

### 3.5 CI/CD, deploy and quality

| Area (paths) | R | A | C | I | Source |
|---|---|---|---|---|---|
| CI workflows and quality gates (`.github/workflows/`, `eslint.config.mjs`, `scripts/*.test.mjs`) | @valav-lem | @valav-lem | Team | Team | Proposed, from CI PRs #103–#110 |
| Cloudflare (OpenNext) deploy (`wrangler.jsonc`, `open-next.config.ts`, `scripts/deploy.sh`) | @valav-lem | @valav-lem | Team | Team | Proposed, from #109 |
| GitHub Actions billing and runners | TBD | @valav-lem (interim) | Team | Team | Open question — see §7 |
| Testing: tokens, Circle client, Console contracts, Bridge, agent tools (`npm run test:*`) | Area author | @valav-lem | Area reviewer | Team | Proposed |

### 3.6 Community

| Area (paths) | R | A | C | I | Source |
|---|---|---|---|---|---|
| Contributor PR triage (`docs/community/CONTRIBUTOR_PR_TRIAGE_2026-11-09.md`) | Maintainers on rotation | @valav-lem | Area owner | Contributors | `CONTRIBUTING.md` (first review within 48 hours) |
| Community moderation (`docs/community/MODERATION_ROTA.md`) | Moderators on the rota | Supriya Padmashini K (rota owner) | @valav-lem | Community | Moderation rota header |
| External communication and Code of Conduct reports (`CODE_OF_CONDUCT.md`) | Maintainers | @valav-lem | @vizi-lem | Community | Proposed |

---

## 4. Cross-repo handoffs — yazhi-dev ↔ yazhi-api

| Handoff | yazhi-dev side | yazhi-api side | Rule |
|---|---|---|---|
| API contracts (`/v1/chat/completions`, OpenAPI) | Bridge client and its contract test (#119) | Owns the contract and its snapshot tests | A contract change lands in yazhi-api first; yazhi-dev follows in its own PR. |
| Console and BFF | `/console/*` screens and `/api/console/*` server routes | Operator RPCs behind `console/` | No browser page holds a server secret; keys stay server-side. |
| Circle auth and sessions | Site session in `src/lib/circle/` and `/api/circle/*` | Accounts, credentials and sessions in `circle/` | Session changes need @valav-lem's security approval on both repos. |
| Guru and Nyaya | Workspaces; live over Circle when signed in, samples otherwise | Education KB, Vaathi agent, legal answer path | Product owners confirm the demo story; engineering owners confirm grounding and refusals. |
| Deployment | Cloudflare (OpenNext) deploy of the site | Production image, deploy units, backups | Each repo deploys on its own; a shared outage is coordinated by @valav-lem. |

---

## 5. PR and review workflow

1. **Small, atomic, stacked pull requests.** Keep a change reviewable in one
   sitting, and stack dependent changes.
2. **Branch names** start with `feat/`, `fix/` or `docs/` and a short topic.
3. **Never write tracker IDs from the Linear team prefix** in branch names, PR
   titles, PR bodies or commits. Refer to an issue in words instead.
4. **Assign every pull request to @valav-lem.**
5. **Never push directly to `main`.** Nobody merges without @valav-lem.
6. **Run lint, tests and build before asking for review** (`npm run lint`,
   `npm run build`, and the matching `npm run test:*`).
7. **Native-speaker review** for Tamil or Telugu text that users will see.

---

## 6. How to change this page

Propose the change in a `docs/` pull request assigned to @valav-lem, and update
the row in the `docs/README.md` index if the page moves.

---

## 7. Open ownership clarifications

These need @valav-lem's confirmation before this page moves from draft to current.

- **Console owner.** This page proposes @vizi-lem, who built most Console
  screens; @ParthibanS2810 ported the UI and added the BFF routes. The December
  task sheet places Yazhi Console in Vijaya Kumar's section. Who is Accountable
  for the Console?
- **Vijaya Kumar and Apex.** Which GitHub handle does Vijaya Kumar use, and is
  this the same person as @parottaaah?
- **Nyaya owner.** The December task sheet lists Nyaya under Supriya. The
  moderation rota names "Supriya Padmashini K". Who is Accountable for the Nyaya
  workspace, and which handle?
- **Preethi's handle.** Both @PREETHI2107 and @VPookieee are collaborators.
  Which one should this page use?
- **Prasanna's handle.** @pinkmanx7 is a collaborator, but nothing on GitHub
  confirms it belongs to Prasanna.
- **Actions billing and runners.** The deploy checks on `main` fail because the
  job is not started: GitHub reports a failed account payment or a reached
  spending limit. This repository has no self-hosted runner registered. Who owns
  restoring billing or attaching a runner?
- **Design accountability.** This page proposes @vizi-lem as Accountable for the
  design system, Bubble UI, language display and accessibility. Confirm.
- **Kadai and Capitol.** Named to Parthiban and Prasanna as products; the
  Accountable owner for the Kadai workspace here is not recorded.
