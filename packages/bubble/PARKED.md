# Parked — the old Bubble UI

The Bubble UI was rebuilt in December 2026: a small, calm set built from
**Material 3** roles, the **shadcn/ui Bubble** composition and the **Guru**
shell. It lives in `src/ui/` and is the package's public surface:

```ts
import { Bubble, Message, Button } from "@yazhi/bubble";
import "@yazhi/bubble/ui/ui.css";
```

Everything the old library exported is still importable, unchanged, from one
place:

```ts
import { TinaiScope, MissionControl, Pill } from "@yazhi/bubble/parked";
```

## What is parked

| Layer | Files | Why it is parked |
|---|---|---|
| Components | `src/components/*` | replaced by `src/ui/{chat,controls,surfaces}.tsx` |
| Modules | `src/modules/*` | app blocks the new UI composes from primitives |
| Pages | `src/pages/*` | page templates tied to the old chrome |
| Mission Control | `src/mission/*` | not part of the simple UI; `/app` still mounts it |
| Tinai environments | `src/tinai/{TinaiScope,TinaiAmbient,MagneticTray,TinaiMark,environments}` | the new UI has no ambient field |
| Hairline figures | `src/hairline/*` | marketing art, not UI |
| Sound | `src/sound/*` | not part of the simple UI |
| Library page | `src/docs/*` | replaced by the `/bubble` gallery |

The non-visual half stays public, because the API and server routes use it:
`src/lib/*` (manifests, runtimes, agents, starters, karupporul),
`src/locales/`, `src/text.ts`, `src/mode.ts`, `src/mode-script.ts` and
`src/tinai/keys.ts`.

## Rules

1. **Nothing new goes in the parked directories.** New UI work goes in
   `src/ui/`.
2. **The parked barrel is temporary.** It exists so `/app`, the four
   workspaces and the marketing site keep building while they migrate. When
   the last import becomes `@yazhi/bubble/ui`, delete `src/parked/` and the
   directories it points at.
3. **Deep imports are not stable.** `@yazhi/bubble/components/*` and friends
   still resolve because the files are still on disk; do not add new ones.
