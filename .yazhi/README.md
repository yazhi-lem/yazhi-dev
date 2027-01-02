# .yazhi/ — internal agent knowledge (yazhi-dev)

Status: current · Owner: Vajra · Verified: 2027-01-02 against `main`
Scope: repo-specific agent map for `yazhi-dev`. Shared/portable skills stay in [`yazhi-skills`](https://github.com/yazhi-lem/yazhi-skills); this directory holds only knowledge specific to this repository.

## Read order

0. [`../YAZHI.md`](../YAZHI.md) — identity: vision, mission, ownership, contribution, final goals.
1. [`../AGENTS.md`](../AGENTS.md) — harness: read order, hard rules, gate, clean focused PR contract.
2. [`./STRUCTURE.md`](./STRUCTURE.md) — the `.yazhi/` layout standard and skill contract.
3. [`./skills/README.md`](./skills/README.md) — repo-local skill index and maintenance rules.
4. [`../README.md`](../README.md) — product overview and quick start.
5. [`../docs/README.md`](../docs/README.md) — current doc index; retired plans live in `../archives/`.

## Internal skills

No repo-local `.yazhi/skills/<name>/SKILL.md` files yet; shared `yazhi-skills` owns the portable workflow (orient, frame, design, implement, test, handoff, review, language and security gates). Add a local skill only for a procedure specific to this tree, and register it in `skills/README.md`, this file, and `../YAZHI.md` in the same PR.

## Important docs inside the repo

| Doc | Why it matters |
|---|---|
| [`../README.md`](../README.md) | Routes, stack and `/chat` backend contract |
| [`../CONTRIBUTING.md`](../CONTRIBUTING.md) | Repo index, local setup and review rules |
| [`../docs/README.md`](../docs/README.md) | Full doc index |
| [`../docs/SITE.md`](../docs/SITE.md) | 3D world, design tokens, audio, build |
| [`../brand-kit/README.md`](../brand-kit/README.md) | Canonical mark, palette, type |

## Rules for this directory

- **Specific beats generic here.** Name the real module, test, and command; a placeholder belongs in `yazhi-skills`.
- **Link, do not copy.** If a detail already lives in `AGENTS.md`, `docs/README.md`, or a shared skill, link it and keep only the decision.
- **Update on boundary changes.** Moving a module, changing a store, or adding a gate updates the owning docs and `AGENTS.md` in the same change.
- **No secrets or customer data.** These files are read by agents; never paste tokens, prompts, corpus text, or personal data.
- **Keep the index current.** Add a row here and in `skills/README.md` when a new internal skill lands.
- **Follow the layout standard.** `STRUCTURE.md` owns the `.yazhi/` tree, the skill contract, and the quality bar; this file is only this repo's map.
