# Yazhi Zero — product face and waitlist

Status: draft (design only) · Owner: Vajra · Drafted: 2026-12-23 · Scope: proposed Yazhi Zero product surfaces, waitlist flow and on-premise consent/privacy UX in yazhi-dev · Expires: 2027-01-22 (promote into #122/#123 when implemented, then archive)

Yazhi Zero is a complete, helpful general AI across Indian mother tongues,
launched as a foundation **beta with a waitlist**. It exposes both the API and
the **product face**. It is ambient, personalised intelligence built from local
environment sensors and mobile data, and it runs strictly **on-premise**: no
cloud round-trip and no third-party telemetry pipeline — இறையாண்மை (Iraiyanmai).

This page designs the product face in `yazhi-dev`: the landing and waitlist
flow, the on-premise consent and privacy screens, and the boundary to the API.
The SQL architecture, schema blueprints and API contract live with the API.

---

## 1. Surfaces

| Surface | Route (proposed) | Purpose |
|---|---|---|
| Landing | `/zero` | Explains Yazhi Zero in one screen: what it does, that it runs on-premise, and one call to action — join the waitlist. |
| Waitlist | `/zero/waitlist` | Collects the minimum needed to invite the person, shows the notice, and confirms the place in the queue. |
| Invite redemption | `/zero/invite` | Redeems a beta invite code against the signed-in Circle account. |
| Beta home | `/app?b=yazhi.zero` (proposed bubble) | The beta product face inside the [`/app` Bubble UI host](APP.md). |
| Privacy & permissions | `/zero/privacy` | Per-purpose consent toggles, sensor permissions, retention choices, sync choice, purge and export. |

## 2. Waitlist flow

1. The person opens `/zero` in their local language and taps **Join the waitlist** (the single gold action on the screen).
2. The form asks only for one contact (email or phone — open decision), the preferred language, and the platform they will use.
3. The notice explains, in the active language: what is stored, that sensor data stays on the device by default, and how to leave the waitlist.
4. On submit, the product face calls `JoinWaitlist` and shows a confirmation with the queue state. A repeat submit with the same contact returns the same place, not an error.
5. When invited, the person receives a single-use invite code and redeems it at `/zero/invite` while signed in to Circle.
6. Leaving the waitlist removes the entry and its contact.

No analytics or tracking script runs on these screens.

## 3. On-premise consent and privacy UX

| Principle | Design |
|---|---|
| Default off | Every sensor and mobile-data purpose starts off. The person turns each one on. |
| One purpose per row | Each row names the purpose in plain words, what is collected, where it stays, and how long it is kept. |
| Separate sync choice | "Sync to my on-prem node" is its own toggle, off by default, and explains that nothing goes to a third party. |
| Retention choice | Each purpose shows its retention period; the person can shorten it. |
| Withdraw and purge | Turning a purpose off asks whether to delete data already collected; "Delete my data" purges a purpose, a device, or everything, and shows the purge result. |
| Export | "Download my data" exports the person's own data. |
| OS permissions | The screen explains why an OS sensor permission is needed before the OS prompt appears, and handles denial without blocking the rest of the app. |

## 4. Language and design

- **One active language at a time**, with a toggle, **local language first**. Never two languages side by side. The existing locale cookie (`yazhi-locale`, default `ta`) and `LocaleSwitcher` carry the choice.
- The waitlist stores the chosen locale so the invite and notices arrive in that language.
- **Yazhi Bubble design system** ([`../packages/bubble/`](../packages/bubble/README.md), [`../brand-kit/`](../brand-kit/README.md)): Cream `#f8f5ef` and Ink `#0a0a0a` grounds, the Cobalt `#1840d8` mark only on cream or white, and Gold `#d3b36a` for the single action on a screen. This is a deliberate choice over `--bronze` (`#c49a38`): `--gold` is the highlight accent, and the action fill uses Ink `#0a0a0a` text for 9.83:1 AA/AAA contrast. Never put white or cream text on gold, and never use gold for text, icons or focus rings on cream/white (1.85:1 / 2.01:1); use Ink or Cobalt for `:focus-visible`. The wordmark is written **Yazhi** in Latin script, as in the brand kit; the Tamil wordmark (`யாழி`) ships as `yazhi-wordmark-tamil-*.svg` and is used only where the brand kit calls for the Tamil-script lockup.
- Tamil and other Indic copy is drafted and marked for native review before release; nothing unreviewed is presented as final.

## 5. API boundary

The product face talks only to the on-prem API, through the typed client in
[`API.md`](API.md) patterns and the Circle session cookies. No token reaches a page.

| Product-face action | API operation (draft) |
|---|---|
| Join the waitlist | `JoinWaitlist` |
| Show waitlist state | `GetWaitlistStatus` |
| Redeem invite | `RedeemBetaInvite` |
| Read / change a purpose | `GetConsent` / `RecordConsent` |
| Delete my data | `PurgeMyData` |
| Download my data | `ExportMyData` |

Boundary rules:

- **No raw sensor telemetry leaves the device or the on-prem boundary.** The product face never sends sensor readings to any other host, and never to a third-party service.
- The web product face does not read device sensors itself; sensor collection belongs to the device app (home repo is an open decision).
- Errors map to stable codes (`INVITE_INVALID`, `CONSENT_REQUIRED`, `SYNC_DISABLED`) and are shown in the active language.

## 6. Delivery phases (product face)

| Phase | Outcome |
|---|---|
| 0 | This design reviewed and open decisions answered. |
| 2 | Waitlist and invite screens wired to the API contract (mock first, then the on-prem API). |
| 3 | Privacy, consent, retention, purge and export screens; beta home bubble. |
| 4 | Beta launch for invited users. |

## 7. Open decisions

1. Waitlist contact: email, phone, or both?
2. Which Indian languages ship in the beta beyond Tamil, English and Hindi (the locales the site supports today)?
3. Which repo owns the mobile device app that collects sensors?
4. Where is `/zero` hosted for the beta: the on-prem node only, or also the public site as a waitlist front that forwards to the on-prem API?
