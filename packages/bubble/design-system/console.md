# Console mode

Yazhi Console is where builders and companies use Yazhi's services: keys, credits, the playground, the gateway, the team. Console mode is **Yazhi Thiṇai at console density**: the same pastel landscapes, rail, flat named bubbles, green go and red stop, confirm gate and settings rows that Guru, Nyaya and Kural use, with the dense parts a developer needs added on top: tables, code, metrics, charts.

It started from the Stitch "Yazhi Console" export (18 screens, Dec 2026), drawn in dark liquid glass with gold actions. v1 keeps its information architecture and content and redraws every screen in Thiṇai, so a school admin buying Guru credits and a student using Guru see one family.

## When to use it

- **Console mode:** the console and every builder or admin surface.
- **Thiṇai mode:** the apps themselves: Guru, Nyaya, Kural, and anything for children or first-time users.
- **Bubble (default):** the public site, Avai, Open Sangam.

## Opting in

```html
<body class="yz-root yc-root" data-theme="light" data-tn="kurinji">
```

Load the tokens, then `components/bundle.css` (in the repo: `packages/bubble/styles/thinai.css` then `console.css`). Console mode needs Thiṇai mode underneath: `yz-` classes and `tn-` tokens do most of the work; `yc-` classes add the console's layout and data parts, and `cn-` tokens their few extra colours.

## Rules

### Themes
- Thiṇai's seven: Kurinji (the console's default), Mullai, Marutham, Neithal, Paalai, High contrast (`data-tn`), and Night (`data-theme="dark"`). Chosen in Settings, saved to the Circle account.
- A workspace may take its product's landscape: Guru's admin in Mullai, Nyaya's in Marutham, Kural's in Paalai, docs in Neithal.
- The pastel tints the ground, the rail, the ledge under panels and the hover. The landscape's deep ink (`cn-tone`) draws chart bars, meters, code commands and link underlines: 4.8:1 or better everywhere.

### Actions
- **Green go** is the one step the screen exists for (Run, Create API key, Sign in, Continue). **Red stop** is no, cancel, or stop a streaming run. In a pair, stop on the left, go on the right.
- **Soft** buttons carry everything else. Gold is only Mission Control's ring.
- **Every change goes through the confirm gate**: revoke a key, remove a member, change a bill. It names the Action, what it Affects and the Undo, then the pair.

### Shape and type
- Flat panels on a 4px pastel ledge, 28px corners. No glass, no glows, no gradients.
- Titles in Thiṇai's rounded face (Baloo Thambi 2), Tamil first with a draft mark; English and a one-line purpose under it.
- Body Nunito. Console density: 15–16px text in tables and help, 48px rows and small buttons (`cn-tap`). Sign in and the confirm pair keep Thiṇai's 56px.
- Labels are sentence case, never uppercase, never tracked. Mono (IBM Plex Mono) only for code, keys, endpoints and model ids.

### Bubbles and icons
- Services are Thiṇai bubbles, the first Tamil grapheme on the service's pastel, always with the name: Avai Kurinji, Guru Mullai, Nyaya Marutham, Kural Paalai, Adhan Neithal.
- Thiṇai's own icons where it has one (ask, book, settings, lock, mail, info, alert, check, cross, send, stop, person, server, language, document, verified); Lucide (ISC) redrawn at Thiṇai's 1.75 stroke for the console's extras (keys, charts, terminal, grid, team, audit).
- An icon never stands alone without a name or an `aria-label`.

### Numbers and money
- Rupees always, Indian grouping: ₹12,450.00 and 1,48,920. Tabular numerals in metrics and tables.
- Dates `01 Dec 2026`; times in IST, named.
- Sample screens carry a "Sample data" chip; sample keys say they are not real.

### Honest states
- The gateway chip is on every page, Tamil first. Offline turns metrics to "—" and "Not reachable"; System health explains how to start `yz serve`.
- Secrets show once, inside the confirm gate, then masked forever.
- Ask Yazhi answers with citations or "தெரியவில்லை" and never acts on its own.

### Access
- Focus: Thiṇai's 3px cobalt ring. Switches state their value in words ("ஆம் · On"). Status chips carry words, not colour alone.
- Tamil is never letter-spaced; Enter never submits while a Tamil input method composes.
- At 390px: the rail becomes a drawer, metrics go two across, tables scroll inside their panel.

## Two looks: Flat and Glass

The same markup has two looks. **Flat** (the default) is Thiṇai as above. **Glass** (`data-look="glass"` on the root) frosts it:

- Panels, metrics, the rail, dialogs and the sidekick become translucent glass over the landscape's aura (its pastel top left, Mission's gold bottom right). Corners 18px; rail and hero 22px.
- Bubbles are lit spheres; Mission Control is a glass droplet that breathes on the welcome panel only.
- Titles in Playfair Display (Tamil in Noto Serif Tamil); labels, table heads and chips in IBM Plex Mono, uppercase, tracked (Latin only).
- The one action is gold (`tn-mission`); stop stays red; soft buttons are glass. No ledges.
- Night (`data-theme="dark"`) turns warm and gold-lit. High contrast (`data-tn="contrast"`) ignores the look and stays flat.
- `prefers-reduced-transparency` swaps glass for solid panels; reduced motion stops the breath.

Offer it in Settings as **Look: Flat · Glass**: Flat for the apps and anything a child uses, Glass for the Console and marketing. Its preview cards live in the Yazhi Thiṇai design system ("Screens · Console glass").

## Components

Surfaces, Landscapes, Button, Pill, SideNav, TopBar, Tabs, Metric, ServiceCard, Table, Code, Chart, Form, Notice, Dialog, Sidekick, Choice: each has a card under "Console · …" and a README. Everything else is Thiṇai's: AppBubble, SideNav and tray, Notice, ConfirmGate, SettingsControls, Conversation.
