#!/usr/bin/env bash
# check.sh — yazhi-dev local gate. One interface across Yazhi repos:
#   ./check.sh                 run all default gates
#   ./check.sh --quick         fast lint/static gates only
#   ./check.sh --only a,b      run only the named gate ids
#   ./check.sh --skip a,b      run all except the named gate ids
#   ./check.sh --list-gates    print "id|mode" lines (mode: quick|full)
#   ./check.sh --help
# Exit: 0 = all selected gates passed; 1 = at least one gate failed; 2 = usage error.
# Logs: .check/logs/<gate>.log. Gates mirror the repo's CI and .yazhi/dev/gate.md.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT" || exit 2
LOGS="$ROOT/.check/logs"
mkdir -p "$LOGS"

GATES=("lint|quick" "tokens|quick" "i18n|quick" "tests|full" "build|full")

ONLY=""
SKIP=""
QUICK=0
while [ $# -gt 0 ]; do
  case "$1" in
    -h|--help) sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    --quick) QUICK=1; shift ;;
    --list-gates) for g in "${GATES[@]}"; do printf '%s\n' "$g"; done; exit 0 ;;
    --only) [ $# -ge 2 ] || { echo "--only needs gate ids" >&2; exit 2; }; ONLY=",$2,"; shift 2 ;;
    --skip) [ $# -ge 2 ] || { echo "--skip needs gate ids" >&2; exit 2; }; SKIP=",$2,"; shift 2 ;;
    *) echo "unknown option: $1 (see --help)" >&2; exit 2 ;;
  esac
done

known() {
  local id="$1" g
  for g in "${GATES[@]}"; do [ "${g%%|*}" = "$id" ] && return 0; done
  return 1
}
if [ -n "$ONLY" ]; then
  IFS=',' read -r -a _ids <<<"${ONLY#,}"
  for id in "${_ids[@]}"; do known "$id" || { echo "unknown gate: $id" >&2; exit 2; }; done
fi
if [ -n "$SKIP" ]; then
  IFS=',' read -r -a _ids <<<"${SKIP#,}"
  for id in "${_ids[@]}"; do known "$id" || { echo "unknown gate: $id" >&2; exit 2; }; done
fi

FAILED=0
PASSED=0
run() {
  local id="$1" cwd="$2"; shift 2
  local log="$LOGS/$id.log"
  : >"$log"
  if ( cd "$ROOT/$cwd" && "$@" ) >>"$log" 2>&1; then
    printf '  ok    %s\n' "$id"
    PASSED=$((PASSED + 1))
  else
    printf '  FAIL  %s\n' "$id" >&2
    FAILED=$((FAILED + 1))
    tail -25 "$log" | sed 's/^/        /' >&2
    echo "        log: $log" >&2
  fi
}


gate_lint() { run lint . npm run lint; }
gate_tokens() { run tokens . npm run test:tokens; }
gate_i18n() { run i18n . npm run i18n:check; }
gate_tests() { run tests . npm test; }
gate_build() { run build . npm run build; }

echo "yazhi-dev check — $ROOT"
for entry in "${GATES[@]}"; do
  id="${entry%%|*}"
  mode="${entry##*|}"
  [ -n "$ONLY" ] && [[ "$ONLY" != *",$id,"* ]] && continue
  [ -n "$SKIP" ] && [[ "$SKIP" == *",$id,"* ]] && continue
  [ "$QUICK" -eq 1 ] && [ "$mode" != "quick" ] && continue
  "gate_${id//-/_}"
done
echo "summary: $PASSED passed, $FAILED failed (logs: ${LOGS#"$ROOT"/})"
[ "$FAILED" -eq 0 ]
