# Running the Console locally

The Console is the operator surface over yazhi-api: health, corpus insight,
domain quality, access and API-key issuance. Everything lives under
`/api/console/**`; the browser UI is a later PR. Until then you drive it with
`curl` — or with the two scripts below.

## One command

```bash
./scripts/console-dev.sh
```

That is the whole setup. It:

1. installs `node_modules` if this is the first run;
2. starts **yazhi-api's gRPC server from source** on `:50061` (skipped if
   something is already listening there);
3. writes `.env.local` — `YAZHI_GRPC_TARGET`, `YAZHI_GRPC_TLS`,
   `YAZHI_CONSOLE_SECRET`;
4. reuses or mints an operator key and saves it to `.env.console-key`
   (gitignored);
5. runs `next dev` on `:3100` in the foreground.

Then, in another shell:

```bash
./scripts/console-smoke.sh
```

It signs in, enters admin mode, and calls every read route — `health`,
`session`, `monitoring`, `overview`, the three insight views, `keys/issuable`,
`domains/legal`, and a corpus page. Exit code is non-zero if anything fails.

## Using a gRPC server you already run

```bash
./scripts/console-dev.sh --target 127.0.0.1:50051 --key "$MY_OPERATOR_KEY"
```

No API is started and nothing is minted. This is what you want against the
`yazhi-local` docker stack.

## Flags

| Flag | Meaning |
|---|---|
| `--port <n>` | Next dev port (default `3100`) |
| `--api-port <n>` | gRPC port when starting yazhi-api from source (default `50061`) |
| `--target <host:port>` | Attach to an existing gRPC server; never start one |
| `--api-dir <dir>` | yazhi-api checkout (default `../yazhi-api`) |
| `--key <key>` | Operator API key to sign in with |
| `--new-key` | Mint a fresh key even if `.env.console-key` exists |
| `--no-api` | Never start yazhi-api (needs `--target` or `YAZHI_GRPC_TARGET`) |

Prerequisites for the default path: a yazhi-api checkout next to this repo with
a `.venv` (`python3 -m venv .venv && .venv/bin/pip install -e '.[dev]'`).

## The routes, by hand

```bash
BASE=http://127.0.0.1:3100
KEY=$(cat .env.console-key)
JAR=$(mktemp)

# who am I? also hands back the CSRF token
curl -s -c "$JAR" "$BASE/api/console/session"

# sign in with an operator key
curl -s -b "$JAR" -c "$JAR" -X POST "$BASE/api/console/session" \
  -H 'Content-Type: application/json' -H "Origin: $BASE" \
  -d "{\"kind\":\"key\",\"apiKey\":\"$KEY\"}"

# reads that need admin mode → elevate first, with the CSRF token
CSRF=$(curl -s -b "$JAR" -c "$JAR" "$BASE/api/console/session" \
  | python3 -c 'import json,sys;print(json.load(sys.stdin)["csrfToken"])')
curl -s -b "$JAR" -c "$JAR" -X POST "$BASE/api/console/session/elevate" \
  -H 'Content-Type: application/json' -H "Origin: $BASE" -H "x-yazhi-csrf: $CSRF" \
  -d '{"reason":"local dev"}'

# now the reads work
curl -s -b "$JAR" "$BASE/api/console/overview"
curl -s -b "$JAR" "$BASE/api/console/monitoring"
curl -s -b "$JAR" "$BASE/api/console/insight/quality"
```

Three things bite everyone once:

- the CSRF header is **`x-yazhi-csrf`**, not `x-csrf-token`;
- elevation and sign-in need an `Origin` header matching the request host;
- `overview`, `domains`, `corpus` and `keys/issuable` are **admin-mode** routes;
  `monitoring` and `insight/*` only need a signed-in operator.

## Stopping

`Ctrl-C` stops Next and any yazhi-api the script started. If it was killed
dirty, the pid is in `.console-api.pid`:

```bash
kill "$(cat .console-api.pid)"   # if you started the API through the script
```

## Working from a dirty checkout

Any branch other than a console branch has no `src/lib/console`. Use a
worktree so your working tree is untouched:

```bash
git worktree add ../yazhi-dev-console feat/console-keys-issuable
cd ../yazhi-dev-console && ./scripts/console-dev.sh
```

Turbopack rejects a **symlinked** `node_modules`, so if you want to avoid a
fresh install in the worktree, hard-link the existing tree:

```bash
cp -al ../yazhi-dev/node_modules node_modules
```

## Known behaviour

- `GET /api/console/health` calls `YazhiSystem.GetHealth` without a key. Current
  yazhi-api lists that service under `OPERATOR_SERVICES`, so against a server
  that enforces it the route answers `401 missing_token`. Against a source
  checkout that still exempts `YazhiSystem`, it answers `200`. The public
  response is narrowed to `status/version/uptimeSeconds/components`; resource
  pressure lives on `/api/console/monitoring`.
- Operator sign-in validates the key with `yazhi.iam.v1.YazhiIam/ListDomains`.
  An older inline proto used `yazhi.v1`; if sign-in answers
  `502 "Circle request failed."`, that is the stale package.
- `ListDomains` proves a **valid operator key**, not `platform.admin` — the real
  check is `DescribeCaller`, which is not on yazhi-api `main` yet.
- Elevation is enforced by Next.js only. yazhi-api audits the operator bearer,
  not the admin token, so admin mode does not appear in its audit trail.
- Console cookies are sealed with AES-256-GCM under `YAZHI_CONSOLE_SECRET`;
  production refuses to seal without one. Password sign-in is rate limited
  per `(ip, email)` in-process, so N replicas allow N×5 failures a minute.
