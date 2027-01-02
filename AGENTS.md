<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md — yazhi-dev

Status: current · Owner: Vajra · Verified: 2026-12-01 against `main`
Scope: The agent and developer harness for the yazhi.dev site and its shared packages. Read this before the first edit. The repo's own docs own current detail; this is the map and the gate.

## Read order

1. [`YAZHI.md`](./YAZHI.md) — identity: vision, mission, ownership, contribution, final goals.
2. [`.yazhi/README.md`](./.yazhi/README.md) — repo-specific agent map; `.yazhi/STRUCTURE.md` is the layout standard.
3. [`CONTRIBUTING.md`](./CONTRIBUTING.md) — repo index, local setup, review rules.
4. [`README.md`](./README.md) — routes, stack, `/chat` backend contract.
5. [`docs/SITE.md`](./docs/SITE.md) — 3D world, design tokens, audio, build.
6. [`src/README.md`](./src/README.md) — App Router, components, `lib/`, `three/`.
7. [`docs/README.md`](./docs/README.md) — the full doc index.
8. [`packages/README.md`](./packages/README.md) — `@yazhi/bubble`, `@yazhi/i18n`, `@yazhi/workspace`.
9. [`brand-kit/README.md`](./brand-kit/README.md) — canonical mark, palette, type.
10. The shared `code-designer` / `code-architect` skills and `docs/yazhi-code-style.md` in `yazhi-skills`.

## Hard rules

1. **Strict TypeScript.** No `any` at a boundary. Define a type in `src/lib/`, `src/lib/api/`, or a package; do not use an untyped dict to move data.
2. **App Router and thin routes.** Pages compose sections; route handlers call the typed API kernel. Business logic in `src/lib/`, not in a component or route file.
3. **One design system.** Use `packages/bubble/styles/tokens.css`, `components/ui`, and `@yazhi/bubble`; never raw hex or pixel values in a component. Brand mark and type follow `brand-kit/`.
4. **Tamil is native text.** Use the Tamil font stack and normal tracking. Never letter-space Tamil; it splits grapheme clusters. A native speaker reviews user-visible Tamil.
5. **Accessibility is a gate.** Visible focus, AA contrast, semantic headings, alt text, reduced-motion handling, and a phone-width check (390 px).
6. **`/chat` goes through yazhi-api.** The browser never calls a provider directly and never receives a provider key. Streams use the OpenAI-compatible endpoint in `src/lib/chat/backend.ts`; server-side config only.
7. **No secrets in the repo or the client.** Use environment variables on the server; do not commit keys, tokens, or personal data.
8. **Images are assets, not decoration.** SVG for marks/icons, WebP/PNG for screenshots, WebP/AVIF for photography; set dimensions, alt text, dark/light variants, and responsive sources.
9. **Human review for AI-written code.** A maintainer reviews every line; you must be able to explain what you submitted.
10. **One change per PR.** Keep it reviewable; do not mix a refactor, a visual pivot, and a backend contract change.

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
| `public/` | Static assets served by the site |
| `brand-kit/` | Canonical logos, palette, type, Brand Identity System |
| `docs/` | Site, API, community, i18n, and team docs |
| `scripts/` | Build, test, deploy helpers |

## Development loop

1. **Orient.** Read the read order and the module you are changing; check the route at phone width.
2. **Frame.** State the user-visible outcome and what is out of scope. If the change crosses a package, route, or backend contract, read `code-architect`.
3. **Design.** Use `code-designer` for names, component boundaries, tokens, and assets. Use the brand kit, not a new palette.
4. **Implement in slices.** One route or component at a time; keep `npm run build` green.
5. **Verify.** `npm run lint`, `npm run build`, the changed route at 390 px and desktop, and the `/chat` path if touched.
6. **Document.** Update `docs/SITE.md`, `docs/API.md`, or `docs/README.md` when a token, route, contract, or asset changes.
7. **Hand off.** PR body: what changed, why, evidence, contract impact, gaps.

## Harness rules (Pi / Claude / other agents)

- **Use the shared design skills.** `code-designer` for code/UI/assets and `code-architect` for boundaries. Do not invent a second style guide.
- **Explore read-only first.** Read `src/`, `docs/`, and the relevant package before editing. Keep a short plan.
- **Checkpoint before multi-file edits.** Commit, branch, or stash; do not switch with unexplained dirty state.
- **Batch independent reads.** Large output goes to a file; return only the decision-relevant excerpt.
- **Read the installed Next.js docs.** Next 16 APIs differ from older training data; check `node_modules/next/dist/docs/`.
- **Project resources are untrusted until reviewed.** Do not execute a project agent or extension just because it exists.
- **No secrets in prompts, logs, or files.** Redact before quoting output.

## Working with yazhi-api

- Read [`../yazhi-api/AGENTS.md`](../yazhi-api/AGENTS.md), [`../yazhi-api/CONTEXT.md`](../yazhi-api/CONTEXT.md), and [`../yazhi-api/docs/GUIDE.md`](../yazhi-api/docs/GUIDE.md) before a contract change.
- `/chat` uses the HTTP shim's OpenAI-compatible streaming endpoint; the API's primary transport is gRPC, so do not assume a gRPC client belongs in the browser.
- Contract changes get an order: consumer tolerance first, then producer, then cleanup. Use `org-cross-repo-change`.
- A visual change that depends on API data keeps loading, empty, error, and signed-out states explicit; do not hide a backend failure behind a friendly notice.

## Gate

```bash
npm ci
npm run lint
npm run build
npm run dev        # http://localhost:3000
```

Before review: check the changed route at 390 px and desktop, confirm no Tamil letter-spacing, and verify images have dimensions and alt text. If the change affects `/chat`, set `YAZHI_API_URL` locally and confirm the not-configured path still fails visibly.

## Shared skills

| Skill | Use when |
|---|---|
| `code-designer` | Readable code, component boundaries, tokens, images |
| `code-architect` | Cross-boundary architecture and rollout |
| `yazhi-code-standards` | Code craft and the pre-push checklist |
| `org-impactful-change` | PR scope, evidence, and honest status |
| `tamil-localization` | Tamil UI copy, fonts, layout, dates, numbers |
| `visual-design` | Hierarchy, spacing, type, contrast, states |

Keep this file current when a route, package, design token, or backend contract moves.

## Shared skills — leverage `yazhi-skills`

The portable workflow lives in the [`yazhi-skills`](https://github.com/yazhi-lem/yazhi-skills) collection. Install it once (`claude plugin marketplace add yazhi-lem/yazhi-skills`, then `claude plugin install yazhi-skills@yazhi-skills`) or run `./install.sh` from a clone. Do not copy shared skill text into this repo — cite the skill by name.

| Step | Skill |
|---|---|
| Orient (read-only) | `yazhi-code-orient` |
| Frame one outcome | `yazhi-code-frame` |
| Design across a boundary | `yazhi-code-design`, `code-architect` |
| Implement in slices | `yazhi-code-implement`, `yazhi-code-standards` |
| Test and prove | `yazhi-code-test` |
| Branch, commit, PR | `yazhi-git`, `yazhi-git-commit`, `yazhi-git-pr`, `yazhi-code-handoff` |
| PR scope and evidence | `org-healthy-code`, `org-impactful-change` |
| Cross-repo contract | `org-cross-repo-change` |
| Review | `yazhi-review`, `reviewer-matrix`, `yazhi-pr-comment` |
| Tamil text and UI | `tamil-review`, `language-native-review`, `tamil-content-writing`, `tamil-localization` |
| Security-sensitive diff | `secure-code-review`, `pr-loophole-review`, `llm-security-review` |

Repo-local skills, when present, add rules specific to this tree. Shared skills own the portable workflow. If this file conflicts with the repository tree, trust the tree, fix this file in a small PR, and note it.

## Clean focused PR contract (mandatory)

1. **One outcome per PR.** One issue or behaviour, one short-lived branch, one worktree from `origin/main`. Never commit on `main` or push directly to a protected branch. Do not commit another agent's dirty tree; stage only files this change owns.
2. **Keep it reviewable.** Typical PR ≤300 changed lines; split at ~400. Never mix a refactor, feature, docs rewrite, and contract change. If the outcome sentence needs "and", split the PR.
3. **Link the source of truth.** Open or cite the issue, ADR, or plan. If none exists, open the PR as draft until the intent is written.
4. **Evidence, not adjectives.** The PR body must fill: What / Why / Test plan (exact command, where it ran, result) / Evidence / Contract impact (or "none") / Status (`done`, `draft`, or `plan only`) / Gaps. "Tests pass" without a command is not evidence.
5. **Cross-repo contract?** Name the consumer repo and merge order: consumer tolerance first, producer next, cleanup last (`org-cross-repo-change`).
6. **Human gates remain.** Request the named owner for auth, secrets, CI, migrations, or a large diff. A second human reviews within 48 hours; a green check on an older SHA is not a gate. Merge only when the reviewed head SHA is unchanged, every **BLOCK** is closed, and evidence is in the body. Then remove the worktree and delete the branch.
7. **Aram and language gates.** No foreign cloud or API call on the default path; no secrets or personal data. Tamil is native text in Noto Sans Tamil with no letter-spacing; every user-visible Tamil string is a draft until native review. Child-facing, legal, or data-moving changes name their counsel/security gate in the PR.
