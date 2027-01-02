# Rules — yazhi-dev

Status: current · Verified: 2027-01-02 against `main`
Scope: hard rules specific to this tree. Shared PR and skill workflow live in [`pr-contract.md`](./pr-contract.md) and [`skills.md`](./skills.md).

- **Strict TypeScript.** No `any` at a boundary. Define a type in `src/lib/`, `src/lib/api/`, or a package; do not use an untyped dict to move data.
- **App Router and thin routes.** Pages compose sections; route handlers call the typed API kernel. Business logic in `src/lib/`, not in a component or route file.
- **One design system.** Use `packages/bubble/styles/tokens.css`, `components/ui`, and `@yazhi/bubble`; never raw hex or pixel values in a component. Brand mark and type follow `brand-kit/`.
- **Tamil is native text.** Use the Tamil font stack and normal tracking. Never letter-space Tamil; it splits grapheme clusters. A native speaker reviews user-visible Tamil.
- **Accessibility is a gate.** Visible focus, AA contrast, semantic headings, alt text, reduced-motion handling, and a phone-width check (390 px).
- **`/chat` goes through yazhi-api.** The browser never calls a provider directly and never receives a provider key. Streams use the OpenAI-compatible endpoint in `src/lib/chat/backend.ts`; server-side config only.
- **No secrets in the repo or the client.** Use environment variables on the server; do not commit keys, tokens, or personal data.
- **Images are assets, not decoration.** SVG for marks/icons, WebP/PNG for screenshots, WebP/AVIF for photography; set dimensions, alt text, dark/light variants, responsive sources.
- **Human review for AI-written code.** A maintainer reviews every line; you must be able to explain what you submitted.
- **Next.js 16 differs from training data.** Read `node_modules/next/dist/docs/` before editing (auto-generated Next.js block in `AGENTS.md` stays).
