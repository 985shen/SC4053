#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SOLC="$ROOT/.tooling/solc-0.8.24"
FORGE="$ROOT/node_modules/@foundry-rs/forge/bin.mjs"

if [[ ! -x "$SOLC" ]]; then
  mkdir -p "$(dirname "$SOLC")"
  curl --fail --location --silent --show-error \
    https://github.com/ethereum/solidity/releases/download/v0.8.24/solc-static-linux \
    --output "$SOLC"
  chmod +x "$SOLC"
fi

cd "$ROOT/contracts"
exec node "$FORGE" "$@" --root "$ROOT/contracts" --use "$SOLC"
