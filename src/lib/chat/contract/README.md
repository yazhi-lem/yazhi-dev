# Chat contract fixtures (copied from yazhi-api)

These four files are yazhi-api's captured answers from `POST /v1/chat/completions`. yazhi-api records them from its real handler with `scripts/capture_chat_contract.py` (yazhi-api #684, #800), and they live there under `endpoints/contract/fixtures/`. `../contract.test.mjs` runs yazhi-dev's chat client (`bridge.ts`, `backend.ts`) against them, so the two repos agree on one shape.

- Copied from: yazhi-lem/yazhi-api `main` at `26f0262` (23 Dec 2026). The fixtures were last changed there in `7d78181`.
- Never edit these files by hand. They are a record of what the API sends.

## Refreshing them

When yazhi-api re-captures its fixtures, copy them here and run the tests. If a test fails, the API changed shape under the site.

```sh
node scripts/check-chat-contract.mjs ../yazhi-api            # reports drift, changes nothing
node scripts/check-chat-contract.mjs ../yazhi-api --write    # copies the API's fixtures here
npm run test:chat-bridge
```
