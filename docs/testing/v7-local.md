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

## Completed validation

At the V7 deployment milestone, the focused V7 suite passed 15 tests, the full
historical Solidity matrix passed 118 tests across 13 suites, and the then-current
frontend suite passed 79 tests across 10 files. The frontend regression suite
has since expanded and, as validated on September 12, 2026, passes 86 tests
across 11 files. Formatting, ESLint, strict TypeScript, contract compilation,
and the production build passed.

The authorized Sepolia deployment and all three public lifecycle paths completed
from commit `5a5bbf727673fad40bef0cb2df9a60a859fedffd`. Both voting markets reached
valid tallies; the token path exercised the dispute fallback, and the stalled
path reached permissionless cancellation. All claims and creator remainders were
pulled, final market ETH and token balances were zero, and repeat-claim
simulations reverted. See the V7 deployment report for public evidence and spend
reconciliation.
