# V7 local validation and Sepolia readiness

V7 is the separately versioned successor to the failed immutable V6 deployment.
It preserves V6's ten-minute commit, reveal, dispute, and cancellation-grace
periods, while reading the complete inherited reputation tuple through V5's
legacy-aware `reputationOf` accessor. V6 remains inspection-only and unchanged.

## Required local acceptance matrix

- The focused V7 suite and every historical Solidity regression pass.
- A nested V4 → V5 → V7 fixture proves that score, evidence, resolved forecast
  count, timestamp, establishment, and voting eligibility survive both legacy
  boundaries even when V5's raw local mapping is empty.
- The first V7 observation starts from inherited values; subsequent observations
  use V7-local state without double counting the legacy record.
- Exact boundaries cover all four ten-minute lifecycle periods.
- The Sepolia setup uses asymmetric 10/20 kSGD stakes and rejects the setup
  before broadcast unless the live inherited scores clear 30% quorum after both
  20% voter caps.
- Deterministic native undisputed, ERC-20 disputed, and stalled/no-quorum
  cancellation paths reconcile all shares, collateral, proceeds, claims, and
  creator remainders.
- Frontend tests cover V7 discovery, creation precedence, collateral, order-book,
  voting, and settlement while V6 remains historical discovery only.
- Formatting, lint, strict TypeScript, frontend tests, production build,
  Solidity compilation, and the full historical Foundry suite pass.

## Sepolia gate

Run `DeployV7` without `--broadcast` using the deployed V5 registry in
`V5_REPUTATION_REGISTRY`. Before requesting authorization, verify the predicted
registry reports the intended voters exactly as V5's `reputationOf` does,
confirm ownership and factory/deployer wiring, record the exact source commit,
and calculate a conservative aggregate budget for deployment and all three live
markets. Broadcasting requires a new explicit authorization naming that commit,
the deployer, the full three-market scope, and a maximum Sepolia-ETH spend.

## Current validation

The focused V7 suite passes 15 tests, including nested credentials and the first
V7 observation. The full historical Solidity matrix passes 118 tests across 13
suites, and the frontend passes 79 tests across 10 files. Formatting, ESLint,
strict TypeScript, contract compilation, and the production build pass. The
read-only Sepolia deployment preflight and its credential-equivalence gate passed
from commit `1e415f4`; no broadcast has been authorized or performed.
