# V6 historical local validation

V6 was an independently versioned accelerated voting candidate. It
preserves V5 market, collateral, order-book, reputation, resolution, and pull
settlement behavior while setting the commit, reveal, dispute, and cancellation
grace periods to ten minutes each. `DeployV6` reads the immutable deployed V5
registry through `V5_REPUTATION_REGISTRY`; it does not migrate V5 state or
liabilities. Local tests passed, but the later Sepolia run found that this
single-level fixture did not cover credentials nested through V4 into V5. See
the V6 deployment report for the failed live result and completed recovery.

## Acceptance matrix

Local sign-off requires all of the following:

- the focused V6 suite and every historical Solidity regression pass;
- exact-boundary coverage for the ten-minute commit, reveal, dispute, and
  cancellation-grace periods;
- an undisputed native-ETH resolution path, including secondary share transfer,
  pull-based seller proceeds, winner claims, and creator settlement;
- a disputed kSGD resolution path in which only the nominated arbitrator may
  resolve the dispute;
- a stalled or no-quorum path that reaches permissionless cancellation and
  refunds current holders using their transferred deterministic basis;
- independent reconciliation of collateral, share, escrow, proceeds, and
  creator liabilities before settlement, followed by zero market collateral,
  escrow, and pending proceeds after all pull claims;
- V6 factory discovery, creation, collateral, reputation, order-book, voting,
  and settlement support in the version-aware frontend while all older factory
  configurations remain intact; and
- an accessible local browser smoke test with screenshots of V6 discovery,
  voting, resolution, and cancellation states.

Use deterministic local accounts only. Time advancement may use Foundry warps
or local JSON-RPC time controls so the matrix does not wait in real time. Do not
weaken the Sepolia chain guard in `DeployV6`; any local broadcast must target a
disposable Anvil instance configured with chain ID `11155111`.

## Current validation

The focused V6 suite contains the twelve copied V5 voting and settlement
regressions, an explicit assertion for the four ten-minute periods, and an exact
tally/finalization boundary regression. On September 8, 2026, all fourteen V6
tests passed. The full historical Solidity run passed 103 tests across twelve
suites, and the frontend run passed 73 tests across ten files. Formatting,
ESLint, strict TypeScript, contract compilation, and the production build also
passed. These deterministic Foundry lifecycles cover undisputed native
resolution, disputed token resolution, and no-quorum permissionless
cancellation; the interactive Anvil/browser screenshot portion of the matrix
remains to be completed.

The subsequently authorized Sepolia deployment is historical and must not be
repeated. Its three markets were cancelled and fully settled after voting was
blocked by the nested-legacy limitation.

## Sepolia preflight

The read-only Sepolia preflight completed without broadcasting. It used the
deployed V5 registry as the legacy reputation source, estimated 10,384,920 gas
and `0.02054194045898904` Sepolia ETH, and predicted these independent V6
addresses:

- registry: `0xC5cabE612296AD3e1AA05AD8bd9B57f0FAFC19cC`;
- kSGD: `0xab4004e0bE6B6d2C7F05A6A5BDaCEC5870d96E07`;
- market deployer: `0x7AC8533C2b17C89AA6Accf82C8fF8F90e735a78B`;
- factory: `0x730E222534325578d2898486449d51946e96050F`.

This preflight is retained as historical evidence. It was followed by an
authorized deployment; it is not authorization to redeploy V6.
