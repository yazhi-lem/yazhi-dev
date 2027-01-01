#!/bin/bash
# Rebuilds public/footer/footer.wasm from blood/footer/footer.blood.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BLOOD="${BLOOD:-$HOME/.blood/bin/blood}"
export BLOOD_CC="${BLOOD_CC:-clang}"
export BLOOD_WASM_LD="${BLOOD_WASM_LD:-wasm-ld}"
if [ ! -x "$BLOOD" ]; then
  echo "blood compiler not found at $BLOOD (set BLOOD=/path/to/blood)" >&2
  exit 1
fi
mkdir -p "$ROOT/public/footer"
cd "$ROOT/blood/footer"
"$BLOOD" test
"$BLOOD" check
"$BLOOD" build --release --target wasm32-unknown-unknown --emit cdylib -o "$ROOT/public/footer/footer.wasm"
echo "built $ROOT/public/footer/footer.wasm"
