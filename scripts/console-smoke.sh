#!/usr/bin/env bash
# Exercise every Console route against a running dev server.
#
#   ./scripts/console-smoke.sh                 # http://127.0.0.1:3100, key from .env.console-key
#   ./scripts/console-smoke.sh --port 3200 --key <api-key>
#
# Signs in with an operator key, enters admin mode, then calls every read
# route and reports pass/fail. Exits non-zero if anything fails.
# See docs/CONSOLE.md.

set -euo pipefail

PORT=3100
BASE=""
KEY=""
JAR=""

usage() {
  cat <<'EOF'
Flags:
  --base <url>   Base URL (default http://127.0.0.1:<port>)
  --port <n>     Port on 127.0.0.1 (default 3100)
  --key <key>    Operator API key (default: .env.console-key)
  -h, --help     This text
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --base) BASE="${2:?--base needs a value}"; shift 2 ;;
    --port) PORT="${2:?--port needs a value}"; shift 2 ;;
    --key)  KEY="${2:?--key needs a value}"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "unknown argument: $1" >&2; usage >&2; exit 2 ;;
  esac
done

BASE="${BASE:-http://127.0.0.1:$PORT}"
ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$ROOT"

if [[ -z $KEY && -f .env.console-key ]]; then
  KEY=$(tr -d '[:space:]' < .env.console-key)
fi
[[ -n $KEY ]] || { echo "no operator key — pass --key or run ./scripts/console-dev.sh first." >&2; exit 1; }

command -v python3 >/dev/null || { echo "python3 is required." >&2; exit 1; }
JAR=$(mktemp)
trap 'rm -f "$JAR" "$CODE_FILE" "$BODY_FILE"' EXIT

PASS=0
FAIL=0
fail_detail=""

jget() { python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin)))' 2>/dev/null || true; }
field() { python3 -c "import json,sys; d=json.load(sys.stdin); print(d$1)" 2>/dev/null || true; }

# body <path> → prints the response body and (re)writes CODE_FILE with the status
CODE_FILE=$(mktemp)
BODY_FILE=$(mktemp)
body() {
  curl -sS -b "$JAR" -c "$JAR" -o "$BODY_FILE" -w '%{http_code}' \
    -m 30 "$BASE$1" >"$CODE_FILE" 2>/dev/null || printf '000' >"$CODE_FILE"
  cat "$BODY_FILE"
}
code() { tr -d '[:space:]' <"$CODE_FILE"; }

check() { # check <name> <path> <expect:json-field-true|status>
  local name=$1 path=$2 want=${3:-ok}
  local out http
  out=$(body "$path"); http=$(code)
  local bad=""
  if [[ $http != 200 ]]; then
    bad="HTTP $http"
  elif [[ $want == ok ]]; then
    [[ $(printf '%s' "$out" | field "['ok']") == True ]] || bad="ok != true"
  fi
  if [[ -z $bad ]]; then
    printf '\033[32m✓\033[0m %-34s %s\n' "$name" "$path"
    PASS=$((PASS + 1))
  else
    printf '\033[31m✗\033[0m %-34s %s — %s\n' "$name" "$path" "$bad"
    fail_detail+="$name ($path): $bad → ${out:0:200}"$'\n'
    FAIL=$((FAIL + 1))
  fi
}

csrf() {
  curl -sS -b "$JAR" -c "$JAR" -m 20 "$BASE/api/console/session" |
    python3 -c 'import json,sys; print(json.load(sys.stdin)["csrfToken"])'
}

json_post() { # json_post <path> <json> [csrf]
  local args=(-sS -b "$JAR" -c "$JAR" -m 20 -X POST "$BASE$1"
    -H 'Content-Type: application/json' -H "Origin: $BASE" -d "$2")
  [[ -n ${3:-} ]] && args+=(-H "x-yazhi-csrf: $3")
  curl "${args[@]}"
}

echo "Console smoke test → $BASE"
echo

# ── public ──────────────────────────────────────────────────────────────────
check "health (public)"        /api/console/health
check "session (public)"       /api/console/session

# ── sign in + elevate ───────────────────────────────────────────────────────
if out=$(json_post /api/console/session "{\"kind\":\"key\",\"apiKey\":\"$KEY\"}"); then
  if [[ $(printf '%s' "$out" | field "['signedIn']") == True ]]; then
    printf '\033[32m✓\033[0m %-34s %s\n' "sign in (operator key)" "POST /api/console/session"
    PASS=$((PASS + 1))
  else
    printf '\033[31m✗\033[0m %-34s %s\n' "sign in (operator key)" "$out"
    FAIL=$((FAIL + 1)); fail_detail+="sign in: $out"$'\n'
  fi
fi

TOKEN=$(csrf || true)
if out=$(json_post /api/console/session/elevate '{"reason":"console smoke test"}' "$TOKEN"); then
  if [[ $(printf '%s' "$out" | field "['ok']") == True ]]; then
    printf '\033[32m✓\033[0m %-34s %s\n' "enter admin mode" "POST /api/console/session/elevate"
    PASS=$((PASS + 1))
  else
    printf '\033[31m✗\033[0m %-34s %s\n' "enter admin mode" "$out"
    FAIL=$((FAIL + 1)); fail_detail+="elevate: $out"$'\n'
  fi
fi

# ── reads ───────────────────────────────────────────────────────────────────
check "monitoring"             /api/console/monitoring
check "quality overview"       /api/console/overview
check "insight: quality"       /api/console/insight/quality
check "insight: access"        /api/console/insight/access
check "insight: pipeline"      /api/console/insight/pipeline
check "issuable domains"       /api/console/keys/issuable
check "domain: legal"          /api/console/domains/legal

out=$(body "/api/console/corpus?domain=legal&pageSize=5")
if [[ $(code) == 200 ]]; then
  printf '\033[32m✓\033[0m %-34s %s\n' "corpus page" "/api/console/corpus?domain=legal"
  PASS=$((PASS + 1))
else
  printf '\033[31m✗\033[0m %-34s HTTP %s\n' "corpus page" "$(code)"
  FAIL=$((FAIL + 1)); fail_detail+="corpus: HTTP $(code)"$'\n'
fi

echo
if [[ $FAIL -eq 0 ]]; then
  printf '\033[32m%s passed, 0 failed.\033[0m\n' "$PASS"
else
  printf '\033[31m%s passed, %s failed.\033[0m\n\n%s' "$PASS" "$FAIL" "$fail_detail"
  exit 1
fi
