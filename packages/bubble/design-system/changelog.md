# Changelog

## v1.0.0 · 8 Dec 2026 · the complete UI/UX pack

Bubble is one system with three modes for every Yazhi surface: Bubble for the site, Thiṇai for the apps, and Console (Thiṇai at console density) for builders and admins.

**Added: Console mode, built on Yazhi Thiṇai**
- The console uses Thiṇai's seven themes, its rail and service tray, flat named bubbles, green go and red stop, confirm gate, settings rows, switches, stepper, conversation and citations.
- `yc-` styles for what Thiṇai did not have: the console shell, metrics, service cards, tables, code, charts, key–value lists, forms, menus, choice cards, the Ask Yazhi sidekick. Appended to `components/bundle.css`; in the repo `packages/bubble/styles/console.css`.
- `cn-` tokens: the landscape's deep ink for charts (per theme), warn and info chips, the 48px console row, the rail width, eight type styles.
- 17 component cards, each with a README; 22 screen cards from sign in to system health across all seven themes, at desktop and 390px, with offline, empty, new-secret and revoke states.
- Sections: Console mode, Console screens, this changelog.

- **Glass look** (`data-look="glass"`) in `console.css`: the same Console frosted, with lit-sphere bubbles, a glass Mission droplet, gold action, serif titles and mono labels, in the five pastels and a warm Night; High contrast stays flat.
- Fixed: the dialog scrim turned light grey at Night; it is now a dark wash in every theme.

**Changed**
- Services take their landscape in every mode: Avai Kurinji, Guru Mullai, Nyaya Marutham, Kural Paalai, Adhan Neithal.
- The README describes three modes.

**From the Stitch export, not kept**
- Dark liquid glass as the only look: replaced by Thiṇai's flat look on 8 Dec, then brought back on 9 Dec as the optional Glass look.
- The indigo light style and its Plus Jakarta Sans / Inter type on four screens.
- Uppercase tracked mono labels: labels are sentence case.
- "YAZH" as a speech service: Yazh is the children's product and stays out of public screens until counsel sign-off; speech belongs to Kural.
- Invented hosts and model names, and "Live" on services in pilot.

## v0 · Nov 2026
- 2 Nov: synced from `packages/bubble`.
- 3 Nov: body type to Nunito and Baloo Thambi 2.
- 9 Nov: Yazhi Thiṇai merged as Thiṇai mode.
- Later in Nov: Guru, Nyaya and Kural screens; AppFrame, MagneticTray and Workspace guidelines.
