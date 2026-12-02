# AppShell

The whole screen: SideNav on the left, the page header (screen name, `† draft` tag, English line, language switch) across the top of the main column, then the content and the Composer.

## Anatomy

- `yz-shell` — set `data-theme` and `data-tn` here. Each app opens in its own thiṇai (Guru `data-tn="mullai"`, Nyaya `"marutham"`, Kural `"paalai"`, all with `data-theme="light"`) unless the person chose a theme in Settings; Night is `data-theme="dark"`.
- `yz-pagehead` — the Guru page header: `yz-pagehead__eyebrow` (app name plus the `† draft` tag), `yz-pagehead__title` (the screen's Tamil name, with the English name in `<small>`), `yz-pagehead__sub` (one Tamil line on what the screen does) and `yz-pagehead__tools` (LanguageToggle). The screen name leads; the app name is a quiet eyebrow. Nyaya and Kural keep `yz-main__top` / `yz-main__app`.

## Guru-only shell

Guru's cards are a standalone Guru build, not a tab of a three-app tray:

- The rail's only mark is `yz-appicon` — the Guru app icon, mint `#b5e2bd` with the dark குரு, rounded 22% so it sits in the bubble family. No parent brand, no wordmark.
- There is **no `yz-tray`** and no mode switch; Nyaya and Kural are not rendered anywhere.
- The page header has no second mark: the screen's own name is the biggest word, and `குரு` sits in a small eyebrow above it.
- The composer's leading control is `yz-avatar` (the person), not Mission Control.
- A conversation header uses `yz-appicon yz-appicon--sm`.
- Content — a Conversation, a Card, a list (`yz-list` / `yz-item`), or Settings.
- `yz-split` — main column plus a 20rem side column for sources or exact figures. It stacks below 900px.
- Blocks inside a screen open with `yz-sec`: an eyebrow, a title and one line of explanation, read as a single group.

## Rules

- One screen, one job, one go/stop pair.
- The `† draft` tag sits in the page eyebrow and stays until a Pulavar reviews it.
