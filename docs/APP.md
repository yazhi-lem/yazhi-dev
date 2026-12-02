# `/app` — the Bubble UI host

Status: current · Owner: Vajra (site/app) · Verified: 2026-12-02 against `feat/bubble-ui-simple`

**An app is a set of bubbles in one host.** `/app` is that host: a tray of app
bubbles, a canvas that runs the selected one, a composer, and deep links for
every state. Everything visual comes from `@yazhi/bubble/ui`.

---

## 1. What is on the screen

```
┌─────────────────────────────────────────────────────────────────────────┐
│  யாழி பயன்பாடு     [App] [Live demo] [Workspaces] [Chat]        ◍      │  AppChrome
├──────────────────┬──────────────────────────────────────────────────────┤
│ YOUR BUBBLES     │  ← Back to the tray   Guru — live demo   [runtime]   │  canvas header
│  filters [All…]  │  Ask only from the Group IV notes …                 │
│  LIVE DEMOS      │  ┌ workspace shell ───────────────────────────────┐  │
│    ◍             │  │ views as tabs · the real Guru screens         │  │
│  AGENT BUBBLES   │  │ thread / composer                             │  │
│    ◍ ◍ ◍ ◍ ◍    │  └────────────────────────────────────────────────┘  │
│  WORKSPACES      │                                                      │
│    ◍ ◍ ◍ ◍       │                                                      │
└──────────────────┴──────────────────────────────────────────────────────┘
```

| Bubble kind | What the canvas shows | Runs | Source |
|---|---|---|---|
| **agent** | the bubble's greeting and a sample question, then your messages and streamed replies | `yazhi-api` (Circle-gated) or the on-device model, per its manifest | `STARTER_BUBBLES` (`packages/bubble/src/lib/starters.ts`) + the registry (`GET /api/bubbles`) |
| **workspace** | the real workspace shell: Guru, Nyaya, Kural, Kadai — the same screen `/guru` serves | the workspace's own modules (all auth-free) | `@yazhi/apps/registry` + `apps/*/meta.ts` |
| **demo** | a real workspace view, mounted in place: Guru's demo over the Group IV lesson notes | the workspace's own retrieval module (on-device) | `DEMO_BUBBLES` (`src/components/app/bubbles.ts`); **Guru** leads |

Page templates were retired with the old Bubble library in December 2026. The
tray is now **live demos → agent bubbles → workspaces**.

Tray order and filters: a language filter (All / Tamil / English / Telugu)
narrows the tray. Sizes come from each bubble's manifest `size` (`s` 40 px,
`m` 48 px, `l` 56 px); the tray has packed and rail views, remembered per
browser and applied after mount so the server output and the first client
render agree.

A **demo** bubble stays inside the host (`?ws=<workspace>&view=<view>`), so the
tray, the canvas and the workspace's own shell remain on screen.

`/app` defaults to the **day** look. A mounted workspace keeps its own look.

---

## 2. URL scheme — everything is a link

| Parameter | Meaning | Example |
|---|---|---|
| `b` | the selected bubble's slug | `/app?b=yazhi.pulavar` |
| `ws` | a workspace whose screen is mounted in the canvas | `/app?ws=guru` |
| `view` | the workspace view mounted in the canvas (`ws` required) | `/app?ws=guru&view=demo` |
| `t` | the thread id (`new`, or a generated id once you ask) | `/app?b=yazhi.pulavar&t=th3&q=…` |
| `q` | the questions in the thread, repeated, oldest first (last 6 kept) | `…&q="இன்றைய சொல் என்ன?"` |

Rules:

- **Bare `/app`** = the tray with the live Guru demo selected and mounted.
- **A choice changes history** (`push`): selecting a bubble, opening a
  workspace, Esc. Back and forward walk your own steps.
- **Detail changes the current entry** (`replace`): each question you ask, so
  the address bar is the conversation and Back does not undo a message.
- **Reload and history restore the same screen**: the server page reads the
  same query parameters and hands them to the host as props (`?ws=` alone
  selects `ws.<id>`; an unknown `?b=` falls back to the default bubble rather
  than 404). A workspace tab click (`?ws=guru&view=ask`) updates the canvas
  without a remount.
- **A mounted workspace keeps its tabs in the host**: every view link points at
  `/app?ws=<id>&view=<view>`, so the tray and canvas stay around it.
- **Answers never travel in a link** — only questions do. A shared thread says
  so, in the visitor's language, and offers "New conversation".

---

## 3. Runtimes — where a reply is computed

| Runtime | Path | Needs | Works offline |
|---|---|---|---|
| `yazhi-api` | browser → `POST /api/bubble/run` through `createClient(httpPort(origin)).runBubble` | a Circle session (401 without) and a network path to yazhi-api | no |
| `device` | browser → `streamOnDevice` from `@yazhi/bubble/lib/runtime` → an OpenAI-compatible server on this machine or LAN (`http://localhost:8080/v1` by default) | a local model server | **yes** |

Selection is `chooseRuntime`: the bubble's `runtime.prefer`, but **always
`device`** when the browser is offline or the bubble has not declared the
`yazhi-api` permission. The header switch (Auto / On-device / yazhi-api)
overrides it; `yazhi-api` is refused for a bubble that did not declare it.

A failed run is explained, not echoed: 401 → "sign in with Circle, or switch to
on-device"; 503 → "yazhi-api is not connected on this deployment"; anything
else → "the agent could not be reached, try the other runtime".

The registry half of the tray is read on the server (`registry-server.ts`)
with a 1.2 s timeout; an empty or failing registry simply yields a smaller tray.

---

## 4. Keyboard map

| Keys | Does | Where |
|---|---|---|
| `↑` `↓` `←` `→` | move between bubbles (roving tabindex — the tray is one tab stop) | tray |
| `Home` / `End` | first / last bubble | tray |
| `Enter` `Space` | open the focused bubble | tray |
| `/` | jump to the composer | anywhere |
| `[` `]` | previous / next runnable bubble (workspaces change route and are skipped) | anywhere, not while typing |
| `Esc` | leave the composer, otherwise back to the tray | anywhere |
| `?` | show / hide this map | anywhere, not while typing |
| `Tab` | tray → canvas → composer → the rest of the page | page order |

Modified shortcuts (`Ctrl`/`⌘`/`Alt`) are never intercepted. The map is also a
button (`?`) in the tray header.

---

## 5. Accessibility and hydration

- **One live region.** The host renders a single `role="status"
  aria-live="polite"`. The canvas speaks once per completed reply — never per
  token, never for a stopped reply.
- **Streamed text is not live.** The thread is a plain ordered list so a long
  stream cannot flood a screen reader.
- **Landmarks and headings**: one `<h1>` per canvas (the bubble's name, focused
  after a selection), `<main>` for the canvas, `<nav>` for the tray.
- **Message semantics**: `Message` / `Bubble` from `@yazhi/bubble/ui`; the tray
  uses real radios with `aria-checked`, and the language/runtime filters are
  real radio groups with arrow-key support.
- **Hydration**: there is no server-rendered thread to hydrate. The first
  client render reproduces the server's seed/`?q=` list from the same pure
  functions (`seedTurns` / `linkTurns`); restored history is folded in after
  mount. The tray's saved view is applied after mount too.
- **Reduced motion**: nothing on the page animates by itself.

---

## 6. Files

| File | What |
|---|---|
| `src/app/app/page.tsx` | request-time page: reads `?b/?ws/?view/?t/?q`, reads the registry, hands props to the host |
| `src/components/app/BubbleAppHost.tsx` | selection, history, keyboard map, live region, deep links |
| `src/components/app/AppChrome.tsx` | site chrome around `/app` (`.bub-root`, day look) |
| `src/components/app/BubbleLauncher.tsx` | the tray: groups, language filter, packed/rail, roving focus |
| `src/components/app/AppCanvas.tsx` | the canvas: header, agent thread, workspace mount, starter chips |
| `src/components/app/ChatComposer.tsx` | the composer on `@yazhi/bubble/ui`, with `focus` / `blur` |
| `src/components/app/bubbles.ts` | the built-in tray as plain data (agent / workspace / demo) |
| `src/components/app/useAppRun.ts` | runtime selection, streaming, stop, errors |
| `src/components/app/copy.ts` | every string the host says, in ta / en / hi |

Reuse, not fork: the UI primitives are `@yazhi/bubble/ui` — `Message`,
`Bubble`, `BubbleContent`, `MessageHeader`, `Card`, `SectionHead`, `Chip`,
`Button`, `TypingDots`. The old `Bubble`, `Panel`, `MessageBubble`,
`PAGE_COMPONENTS` and `ModeSwitch` were removed with the parked library.

---

## 7. Notes

- Everything on a template screen used to be sample data; that surface is gone.
  The remaining sample data is labelled where it appears.
- The workspace mounted in the canvas is the real shell from
  `@yazhi/workspace`; it owns its composer, so the host does not draw a second.
- A mounted workspace keeps its own look; `/app` stays on day.
