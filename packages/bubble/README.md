# @yazhi/bubble

The Bubble UI, and the data a bubble is made of.

```ts
import { Bubble, Message, Button } from "@yazhi/bubble";
import "@yazhi/bubble/ui/ui.css";
```

## The UI — `src/ui/`

A small, calm set built from three sources: **Material 3** roles (colour,
type, shape, elevation, state, motion), the **shadcn/ui Bubble** composition
(bubbles, messages, reactions, groups) and the **Guru** shell (room to
breathe).

| File | What it holds |
|---|---|
| `ui.css` | `--md-sys-*` tokens and the `bub-` component styles |
| `chat.tsx` | `Bubble`, `BubbleGroup`, `BubbleContent`, `BubbleReactions`, `Message`, `MessageHeader`, `MessageContent`, `MessageMeta`, `Thread`, `TypingDots`, `Composer`, `Citation`, `SourceCard`, `Reader` |
| `controls.tsx` | `Button`, `LinkButton`, `IconButton`, `Chip`, `Segmented`, `Switch`, `Field`, `Input`, `Textarea`, `Select`, `Checkbox`, `Choice`, `Option`, `Stat`, `Meter`, `Dialog` |
| `surfaces.tsx` | `Card`, `SectionHead`, `Stack`, `Inline`, `Split`, `List`, `Grid`, `Row`, `Tile`, `Cover`, `AppIcon`, `Avatar`, `IconBubble`, `EmptyState`, `Notice` |

Live at **yazhi.dev/bubble**.

## The data — everything else in `src/`

The non-visual half the API and server routes use: `lib/` (manifest schema,
runtime, agents, starters, karupporul, semver helpers), `locales/` (the
library's own copy), `text.ts` (grapheme-safe text), `mode.ts` and
`mode-script.ts` (light/dark, no flash), and `lib/tinai-keys.ts`.

The workspaces in `/apps` and the shared shell in `/packages/workspace` build
on `@yazhi/bubble/ui`.

## What was removed

The old three-layer library (`components/`, `modules/`, `pages/`), the tinai
environments, Hairline figures, Mission Control, sound, the HTML design
system (`design-system/`) and the builder playground were removed in December
2026. The site's brand art now lives in `src/components/{hairline,tinai,mission}`.
