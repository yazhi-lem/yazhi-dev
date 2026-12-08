#!/usr/bin/env bash
# Run the Console locally, end to end, in one command.
#
#   ./scripts/console-dev.sh                 # yazhi-api from source on :50061, Next on :3100
#   ./scripts/console-dev.sh --target 127.0.0.1:50051   # attach to a gRPC server you already run
#   ./scripts/console-dev.sh --key <api-key>            # skip minting
#
# It (1) checks node_modules, (2) starts yazhi-api's gRPC server from source if
# the target is not already listening, (3) writes .env.local, (4) reuses or
# mints an operator key saved to .env.console-key (gitignored), and (5) runs
# `next dev` in the foreground. Ctrl-C stops Next and any API it started.
# See docs/CONSOLE.md.

set -euo pipefail

PORT=3100
API_PORT=50061
TARGET=""
KEY=""
API_DIR=""
START_API=1
NEW_KEY=0

die() { printf '\033[31m✗\033[0m %s\n' "$*" >&2; exit 1; }
say() { printf '\033[36m·\033[0m %s\n' "$*"; }
ok()  { printf '\033[32m✓\033[0m %s\n' "$*"; }

usage() {
  sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'
  cat <<'EOF'

Flags:
  --port <n>       Next dev port (default 3100)
  --api-port <n>   gRPC port when starting yazhi-api from source (default 50061)
  --target <hp>    Attach to an existing gRPC target instead of starting one
  --api-dir <dir>  yazhi-api checkout (default ../yazhi-api)
  --key <key>      Operator API key to sign in with
  --new-key        Mint a fresh operator key even if one is saved
  --no-api         Never start yazhi-api (requires --target or YAZHI_GRPC_TARGET)
  -h, --help       This text
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --port)      PORT="${2:?--port needs a value}"; shift 2 ;;
    --api-port)  API_PORT="${2:?--api-port needs a value}"; shift 2 ;;
    --target)    TARGET="${2:?--target needs a value}"; START_API=0; shift 2 ;;
    --api-dir)   API_DIR="${2:?--api-dir needs a value}"; shift 2 ;;
    --key)       KEY="${2:?--key needs a value}"; shift 2 ;;
    --new-key)   NEW_KEY=1; shift ;;
    --no-api)    START_API=0; shift ;;
    -h|--help)   usage; exit 0 ;;
    *)           die "unknown argument: $1 (try --help)" ;;
  esac
done

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$ROOT"

[[ -d src/lib/console ]] || die "no src/lib/console here — check out a console branch first (e.g. feat/console-keys-issuable)."
command -v node >/dev/null || die "node is required."
command -v python3 >/dev/null || die "python3 is required."

listening() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

# ── 1. dependencies ─────────────────────────────────────────────────────────
if [[ ! -d node_modules ]]; then
  say "installing node_modules (first run)…"
  npm install --no-audit --no-fund
else
  ok "node_modules present"
fi

# ── 2. the gRPC target ──────────────────────────────────────────────────────
API_PID=""
CHILD=""
if [[ $START_API == 1 && -z $TARGET ]]; then
  TARGET="127.0.0.1:$API_PORT"
  if listening "$API_PORT"; then
    ok "yazhi-api already listening on :$API_PORT"
  else
    API_DIR=$(cd "${API_DIR:-$ROOT/../yazhi-api}" 2>/dev/null && pwd) \
      || die "yazhi-api checkout not found — pass --api-dir, or --target to use a running server."
    PY="$API_DIR/.venv/bin/python"
    [[ -x $PY ]] || die "missing $API_DIR/.venv — run: cd $API_DIR && python3 -m venv .venv && .venv/bin/pip install -e '.[dev]'"

    say "starting yazhi-api gRPC on :$API_PORT…"
    pushd "$API_DIR" >/dev/null
    setsid env GRPC_PORT="$API_PORT" "$PY" -m services.server >"$ROOT/.console-api.log" 2>&1 &
    API_PID=$!
    printf '%s\n' "$API_PID" >"$ROOT/.console-api.pid"
    popd >/dev/null

    for _ in $(seq 1 120); do listening "$API_PORT" && break; sleep 0.5; done
    if ! listening "$API_PORT"; then
      tail -n 15 "$ROOT/.console-api.log" >&2 || true
      die "yazhi-api did not come up on :$API_PORT (log: .console-api.log)"
    fi
    ok "yazhi-api up on :$API_PORT (pid $API_PID)"
  fi
elif [[ -z $TARGET ]]; then
  TARGET="${YAZHI_GRPC_TARGET:-}"
  [[ -n $TARGET ]] || die "--no-api needs --target or YAZHI_GRPC_TARGET."
fi

cleanup() {
  trap - EXIT INT TERM
  if [[ -n $CHILD ]]; then
    # npm was started with setsid, so its pid is its process-group id.
    kill -TERM -- "-$CHILD" 2>/dev/null || true
  fi
  if [[ -n $API_PID ]] && kill -0 "$API_PID" 2>/dev/null; then
    say "stopping yazhi-api (pid $API_PID)"
    kill -TERM -- "-$API_PID" 2>/dev/null || kill -TERM "$API_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

# ── 3. .env.local ───────────────────────────────────────────────────────────
SECRET=$(python3 - <<'PY'
import re, secrets, pathlib
p = pathlib.Path(".env.local")
cur = ""
if p.exists():
    m = re.search(r"^YAZHI_CONSOLE_SECRET=(.*)$", p.read_text(), re.M)
    cur = (m.group(1).strip() if m else "")
print(cur or secrets.token_urlsafe(32))
PY
)
upsert() {
  python3 - "$1" "$2" <<'PY'
import pathlib, re, sys
key, value = sys.argv[1], sys.argv[2]
p = pathlib.Path(".env.local")
p.touch()
lines = p.read_text().splitlines()
out, seen = [], False
for line in lines:
    if line.startswith(key + "="):
        out.append(f"{key}={value}"); seen = True
    else:
        out.append(line)
if not seen:
    out.append(f"{key}={value}")
p.write_text("\n".join(out) + "\n")
PY
}
upsert YAZHI_GRPC_TARGET "$TARGET"
upsert YAZHI_GRPC_TLS ""
upsert YAZHI_CONSOLE_SECRET "$SECRET"
ok ".env.local → YAZHI_GRPC_TARGET=$TARGET"

# ── 4. operator key ─────────────────────────────────────────────────────────
KEY_FILE=".env.console-key"
if [[ -z $KEY && $NEW_KEY == 0 && -f $KEY_FILE ]]; then
  KEY=$(tr -d '[:space:]' <"$KEY_FILE")
fi
if [[ -z $KEY ]]; then
  [[ -n ${API_DIR:-} ]] || die "no saved key and no yazhi-api checkout to mint one — pass --key."
  PY="${PY:-$API_DIR/.venv/bin/python}"
  say "minting an operator key…"
  KEY=$(cd "$API_DIR" && "$PY" - <<'PY'
from auth import keys
print(keys.create(domain="core", role="core.admin", label="console-dev")[1])
PY
) || die "could not mint a key — pass --key with an operator API key."
  umask 077 && printf '%s\n' "$KEY" >"$KEY_FILE"
  ok "operator key saved to $KEY_FILE"
else
  ok "using operator key ${KEY:0:14}…"
fi

# ── 5. next dev ─────────────────────────────────────────────────────────────
cat <<EOF

  Console API   http://127.0.0.1:$PORT/api/console/health
  gRPC target   $TARGET
  operator key  $KEY

  Smoke test    ./scripts/console-smoke.sh --port $PORT
  Stop          Ctrl-C

EOF

setsid npm run dev -- -p "$PORT" &
CHILD=$!
wait "$CHILD" 2>/dev/null || true
