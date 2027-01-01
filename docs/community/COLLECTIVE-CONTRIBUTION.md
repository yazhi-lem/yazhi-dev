# How the collective contributes: Indian language tech, in the open

**Status:** Draft for review. It proposes how contributors work together across languages; nothing here changes `CONTRIBUTING.md` until maintainers accept it.
**Date:** 25 December 2026
**Proposed owners (confirm in Linear):** Supriya Padmashini K (community), Valavan K (engineering and editorial gate), with a language steward for each active language.
**Read with:** [`CONTRIBUTING.md`](../../CONTRIBUTING.md) (setup and PR rules), [`CODE_OF_CONDUCT.md`](../../CODE_OF_CONDUCT.md), [`BUILDERS-PROGRAM.md`](BUILDERS-PROGRAM.md) (language circles, `/hub`), [`CAMPUS-CHAPTERS.md`](CAMPUS-CHAPTERS.md) (student chapters).

---

## 1. The idea

Yazhi is a collective, not a company with volunteers around it. Code, data, review and teaching are all contributions, and each one is credited the same way. People join for one language. They stay because the same tools, the same review and the same credit work for every language.

Three commitments hold the collective together:

1. **One process for every language.** A Telugu or Odia contributor follows the same steps as a Tamil one. Only the reviewer changes.
2. **Two kinds of review.** Technical review checks that it works. Language review checks that it reads as native text. User-visible work needs both.
3. **Credit for all work.** A corpus annotator, a string reviewer and a code author are named in the same list.

## 2. What counts as a contribution

| Kind | Examples | Where it lands |
|---|---|---|
| **Code** | Fixes, features, tests | Any `yazhi-lem` repo (see `CONTRIBUTING.md` §2) |
| **Bubbles** | A `yazhi.bubble/v1` manifest for a language | `/hub`, after maintainer review |
| **Data and corpus** | Text, word lists, annotations, with source and licence stated | `open-sangam`, `adhan` |
| **Evaluation** | Tokenizer benchmarks, test sets, error reports for a language | `adhan` |
| **Language review** | Checking UI strings, docs and bubbles in your native language | Review comments on PRs |
| **Docs and teaching** | Guides, translations written natively, recorded build sessions, chapter workshops | `docs/`, `yazhi-skills` |
| **Community care** | Triage, answering questions, moderation shifts | Discord, issues, `MODERATION_ROTA.md` |

## 3. Roles (anyone can grow into the next one)

| Role | Who | Can do |
|---|---|---|
| **Contributor** | Anyone who has accepted the Code of Conduct | Open issues and PRs, publish bubbles for review |
| **Language steward** | A native speaker with at least 3 accepted language reviews | Approve or reject user-visible text in their language |
| **Reviewer** | A contributor with at least 5 merged PRs in a repo | Give the first technical review in that repo |
| **Maintainer** | Named per repo by the existing maintainers | Merge, approve bubbles (`YAZHI_MAINTAINERS`), set priorities |
| **Chapter lead** | A student who runs a campus chapter | Organise sessions, mentor first-time contributors |

The thresholds are proposals. Maintainers confirm each promotion in writing, and the list of stewards, reviewers and maintainers is public.

## 4. How a piece of work moves

1. **Find.** Pick an issue labelled `good first issue`, or one tagged with your language, such as `lang:te`. If nothing fits, open an issue saying what you want to build.
2. **Claim.** Comment on the issue, so two people don't do the same work. A claim with no activity for 14 days is released.
3. **Build.** Follow the repo's README and `CONTRIBUTING.md`. Keep one change per PR.
4. **Review.**
   - Technical review comes from a reviewer or maintainer, and the first one arrives within 48 hours.
   - Language review comes from the steward for each language the change shows to users.
   - The author never reviews their own work.
5. **Merge or publish.** A maintainer merges the PR or approves the bubble.
6. **Credit.** The contributor's name goes into the release notes and the contributor list, with the kind of contribution.

If a language has no steward yet, its user-visible text waits. Say so on the PR rather than merging it unreviewed.

## 5. Language circles

Each language that people contribute in gets a circle:

- a **steward** (native speaker) and, ideally, a backup;
- an issue label, such as `lang:ta`, `lang:te` or `lang:ur`;
- a Discord channel or Space;
- a short glossary of technical terms for that language, written by the circle, for consistent UI text.

A circle is **active** once it has a steward and two reviewed contributions. Its tags follow the list in `src/lib/community/languages.ts`: the 22 languages of the Eighth Schedule, and English.

## 6. Rules that do not bend (Aram harness)

These are not up for a vote. A contribution that breaks one is not merged, however good it is.

1. **Every claim has a source.** Data contributions state where the text came from and its licence. A bubble that answers facts cites its source or says it does not know.
2. **Data stays home.** No contribution adds a call to a foreign AI API in production, or sends users' data out of India. Using AI tools while you write code is allowed, as `CONTRIBUTING.md` §5 says; a maintainer reviews every line.
3. **Think, then act.** Changes to infrastructure or data stores need a plan and a human confirm.
4. **Children first.** Contributors and builders are 18+. No contribution targets children outside the Yazh family flow and its safeguards.
5. **Ship what we said.** Drafts are marked as drafts. Nobody calls work done before it is merged.

Also: no caste content in any language, and native text is never letter-spaced.

## 7. Data, licences and ownership

- **Code** is under the licence of the repo it lands in (this repo: GPL-3.0, see `LICENSE`).
- **Data:** the contributor states the source and licence in the PR. Do not contribute text you have no right to share. Do not scrape copyrighted text. Never include personal data.
- **Bubbles** belong to the Circle account that published them. Forks record `forkedFrom`.
- Each data repo sets its own licence for corpus contributions. Read it before you contribute.

## 8. How the collective decides

- **Proposals** are PRs to `docs/community/`, like this one.
- **Lazy consensus:** if no maintainer objects within 7 days, a proposal is accepted. An objection must say what would change the maintainer's mind.
- **Ties** go to the maintainers of the repo concerned. For anything that crosses repos, the engineering and editorial gate decides.
- **The Aram rules** (§6) are not decided this way.

## 9. Keeping review from becoming the bottleneck

The 2026-11-09 triage found external PRs that had waited up to 102 days. To stop that happening again:

- **Monday triage:** every open external PR gets a reply, even if the reply is "not yet, and here is why".
- **Labels on arrival:** `needs-rebase`, `needs-author`, `ready-for-review`, `needs-language-review`.
- **Size cap:** a PR over about 400 changed lines is split before review.
- **Capacity first:** a sprint or chapter event plans its review capacity before it plans its turnout.
- **The 48-hour promise is only kept if the review rota is staffed.** If it is not staffed, change the promise in `CONTRIBUTING.md`.

## 10. Measures (proposed; there is no baseline)

| Measure | Why |
|---|---|
| Contributors with at least one merged or published contribution, per language | breadth of the collective |
| Share of contributions that are not code (data, review, teaching) | whether credit really covers all work |
| Median hours to first review | the funnel that leaked before |
| Active language circles | languages with a steward and two reviewed contributions |
| Returning contributors (a second contribution within 60 days) | whether people stay |

## 11. Open decisions

1. The role thresholds in §3.
2. Where the contributor list lives (`CONTRIBUTORS.md`, a page on yazhi.dev, or both).
3. The licence for corpus contributions in each data repo.
4. Whether stewards are recognised beyond credit, for example in a Yazhi Academy certificate.
5. When this proposal, once accepted, moves into `CONTRIBUTING.md`.
