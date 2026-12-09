# Console screens

Twenty-two screen cards under "Console screens": every screen from the Stitch export, redrawn in Thiṇai's look, plus the states it was missing. They are spread across the seven themes on purpose, so each theme is seen working.

## Map

| Screen | Card | Purpose | Theme · state |
|---|---|---|---|
| Sign in | ConsoleSignIn, ConsoleSignInPhone | Email and password, or Google | Kurinji; phone in High contrast |
| Forgot password | ConsoleForgotPassword | Send a reset link (30 minutes) | Kurinji |
| Verify email | ConsoleVerifyEmail | Six-digit code (10 minutes) | Mullai · part-filled |
| Choose a workspace | ConsoleWorkspacePick | Personal or Company, step 1 of 2 | Kurinji · Personal chosen |
| Set up · personal | ConsoleOnboardPersonal | Name, interests, default service | Kurinji · Avai default |
| Set up · company | ConsoleOnboardCompany | Create, or join with an invite | Marutham |
| Overview | ConsoleOverview, ConsoleOverviewNight, ConsoleOverviewPhone | Greeting, metrics, services, activity, gateway | Kurinji; Night; phone in Mullai |
| Services | ConsoleServices | Four services and Adhan; Avai's spec and request | Kurinji |
| Playground | ConsolePlayground | Configure, a Thiṇai conversation with citations, the exact request | Kurinji · 200 OK, cited, one "தெரியவில்லை" |
| API keys | ConsoleApiKeys | Masked keys, copy id, revoke | Kurinji |
| New API key | ConsoleApiKeyCreated | The one time a secret is shown, in the confirm gate | Kurinji |
| Revoke a key | ConsoleApiKeyRevoke | Action, Affects, Undo; stop and go | Kurinji |
| Usage & credits | ConsoleUsage | Balance, spend, by service, billing | Marutham |
| Apps | ConsoleApps | One app per thing you build | Kurinji · one app and the empty card |
| Team & access | ConsoleTeam | Personal has no members; roles in a company | Kurinji · gateway offline |
| Audit log | ConsoleAudit | Who changed what | Kurinji · browser-kept note |
| Documentation | ConsoleDocs | Transport and the repo docs that own the contracts | Neithal |
| Settings | ConsoleSettings | Thiṇai's settings rows: theme, language, text size, motion | Kurinji |
| System health | ConsoleHealth | Is the gateway up | Paalai · offline, how to start it |

Stitch's two Team & access variants became one. Its invented hosts and models were replaced with the real contract: yazhi-api's OpenAI-compatible `/v1/chat/completions` with `model` set to the service, `yz serve` for the local gateway (gRPC :50051), and Adhan Nano v1 as the open model.

## Flows

1. **New builder:** Sign in → Verify email → Choose a workspace → Set up · personal → Overview.
2. **New company:** … → Choose a workspace (Company) → Set up · company → Overview → Team & access to invite.
3. **First call:** Overview → Services → Open in playground → Run → copy the curl → API keys → Create API key → New API key ("I have stored it") → call from code.
4. **Retire a key:** API keys → the row's revoke → Revoke a key (confirm gate) → the row shows "Revoked".
5. **Something is wrong:** the gateway chip turns red → System health → `yz serve` → Check again.
6. **Money:** Overview balance → Usage & credits → by service → billing.

## States every data screen must have

- **Loading:** the gateway chip says "Checking"; panels keep their shape with "—". No spinners in panels.
- **Empty:** Mission Control, one sentence, one green button.
- **Offline:** red gateway chip; metrics "—" and "Not reachable"; System health explains.
- **Signed out:** sign in; theme and language still one press away.
- **Error:** what failed, where (gateway, yazhi-api, network), what to try. Never hidden behind a friendly notice.
