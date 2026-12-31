#!/bin/bash
# Rebuilds public/ocean/ocean.wasm from blood/ocean/ocean.blood.
# Needs the Blood compiler (v0.0.28) plus clang and wasm-ld for
# wasm32-unknown-unknown. Override the tool paths with BLOOD_CC and
# BLOOD_WASM_LD; BLOOD defaults to ~/.blood/bin/blood.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BLOOD="${BLOOD:-$HOME/.blood/bin/blood}"
export BLOOD_CC="${BLOOD_CC:-clang}"
export BLOOD_WASM_LD="${BLOOD_WASM_LD:-wasm-ld}"

if [ ! -x "$BLOOD" ]; then
  echo "blood compiler not found at $BLOOD (set BLOOD=/path/to/blood)" >&2
  exit 1
fi

mkdir -p "$ROOT/public/ocean"
cd "$ROOT/blood/ocean"
"$BLOOD" test
"$BLOOD" check
"$BLOOD" build --release --target wasm32-unknown-unknown --emit cdylib -o "$ROOT/public/ocean/ocean.wasm"
echo "built $ROOT/public/ocean/ocean.wasm"
