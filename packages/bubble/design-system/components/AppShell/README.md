# AppShell

The whole screen: SideNav on the left, the app header (Tamil name, draft tag, English line, language switch) across the top of the main column, then the content and the Composer.

## Anatomy

- `yz-shell` — set `data-theme` and `data-tn` here. Each app opens in its own thiṇai (Guru `data-tn="mullai"`, Nyaya `"marutham"`, Kural `"paalai"`, all with `data-theme="light"`) unless the person chose a theme in Settings; Night is `data-theme="dark"`.
- `yz-main__top` — `yz-main__app` (`yz-hello yz-hello--sm`) and `yz-main__tools` (LanguageToggle).

## Guru-only shell

Guru's cards are a standalone Guru build, not a tab of a three-app tray:

- The rail's only mark is `yz-appicon` — the Guru app icon, mint `#b5e2bd` with the dark குரு, rounded 22% so it sits in the bubble family. No parent brand, no wordmark.
- There is **no `yz-tray`** and no mode switch; Nyaya and Kural are not rendered anywhere.
- The page header has no second mark: the title `குரு` is the name.
- The composer's leading control is `yz-avatar` (the person), not Mission Control.
- A conversation header uses `yz-appicon yz-appicon--sm`.
- Content — a Conversation, a Card, a list (`yz-list` / `yz-item`), or Settings.
- `yz-split` — main column plus a 20rem side column for sources or exact figures. It stacks below 900px.

## Rules

- One screen, one job, one go/stop pair.
- The app name in the header carries `† draft` until a Pulavar reviews it.
