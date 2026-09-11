# V5 local validation

Date: September 7, 2026

This report records local-only validation of the independently versioned V5
candidate. No Sepolia transaction was signed or broadcast, and the results do
not authorize a public deployment or make the contracts production-ready.

## Environment

- Node.js `v24.15.0`
- npm `11.4.2`
- Foundry `1.7.1`
- Solidity `0.8.24`
- Local integration chain: Anvil `1.7.1`, chain ID `31337`

`npm ci` reported upstream peer/deprecation warnings and 36 dependency audit
findings (24 moderate and 12 high). These findings are not V5 test failures, but
they remain dependency-maintenance work before any production use.

## Automated results

| Area                  | Command                                                                         | Result                              |
| --------------------- | ------------------------------------------------------------------------------- | ----------------------------------- |
| Formatting            | `npm run format:check`                                                          | Pass                                |
| TypeScript lint       | `npm run lint`                                                                  | Pass                                |
| TypeScript types      | `npm run typecheck`                                                             | Pass                                |
| Solidity compilation  | `npm run contracts:compile`                                                     | Pass with Foundry advisory lints    |
| Focused V5 contracts  | `bash scripts/forge.sh test --match-contract PredictionMarketV5VotingTest -vvv` | 12 passed                           |
| All contract versions | `npm run contracts:test`                                                        | 89 passed, including 768 fuzz cases |
| Focused V5 UI         | `npm run test -- components/v5-resolution-voting.test.tsx`                      | 5 passed                            |
| All frontend tests    | `npm run test`                                                                  | 70 passed                           |
| Production frontend   | `npm run build`                                                                 | Pass                                |

Foundry's advisory output includes deliberate timestamp-boundary comparisons
and checked narrowing sites across historical contracts. The compiler completed
successfully; these warnings were not suppressed as part of this test-only
change.

## V5 requirement matrix

| Requirement                            | Local evidence                                                                                     | Result |
| -------------------------------------- | -------------------------------------------------------------------------------------------------- | ------ |
| Established participants only          | Outsider, creator, and arbitrator rejection; forecast/evidence eligibility setup                   | Pass   |
| Commit-reveal secrecy                  | Domain-separated commitment, wrong-salt rejection, replacement, and double-reveal rejection        | Pass   |
| Topic reputation and net exposure      | Frozen acquisition-score test and inherited V4 influence/accounting regressions                    | Pass   |
| 20% individual cap                     | Explicit capped-weight assertion                                                                   | Pass   |
| 30% quorum                             | Successful tally plus no-quorum rejection and cancellation fallback                                | Pass   |
| Unique outcome selection               | Successful weighted tally and finalization                                                         | Pass   |
| Dispute window                         | Revealed-voter restriction, repeat-dispute rejection, and early-finalize rejection                 | Pass   |
| Arbitrator fallback only after dispute | Non-arbitrator and invalid-outcome rejection, followed by arbitrator resolution                    | Pass   |
| Permissionless stalled cancellation    | Exact cancellation eligibility and early-cancellation rejection                                    | Pass   |
| Pull settlement and solvency           | Native resolution and ERC-20 cancellation end with zero market collateral                          | Pass   |
| Historical isolation                   | Complete V1 through V4 contract regression suite                                                   | Pass   |
| Frontend action gating                 | Commit/reveal arguments, salt validation, chain gating, role controls, and confirmed-state refetch | Pass   |

## Anvil deployment smoke test

The V5 deployment script was broadcast only to a disposable Anvil chain. The
registry, controlled kSGD token, market deployer, and factory deployed
successfully. Read-only checks confirmed:

- the factory referenced the deployed V5 registry and market deployer;
- the registry and market deployer both referenced the V5 factory;
- kSGD was enabled with six decimals;
- the factory initially contained zero markets; and
- a native-collateral V5 market could be created and discovered through the
  factory, increasing `marketCount()` from zero to one.

The in-process Foundry suite supplies the lifecycle portion of local-chain
validation because it uses the same compiled contracts while providing exact,
deterministic time travel and account impersonation. It covers native voting,
undisputed finalization, disputed arbitrator resolution, stalled cancellation,
ERC-20 refunds, winner and creator claims, and zero residual collateral.

Generated Anvil broadcast and cache files remained ignored and were not added
to version control.

## Limitations and release decision

- No browser screenshot was recorded because this change adds tests and a test
  report without changing the rendered application.
- No Sepolia preflight or live transaction was performed.
- The contracts remain unaudited.
- The npm dependency audit findings remain open.
- V5 is retained for historical inspection and is not the default for new
  creation. Its Sepolia voting matrix did not complete before the market windows
  expired; V7 is the active, live-validated successor.

**Decision:** the V5 candidate passed its expanded local validation suite but is
now historical. V7 is the active Sepolia demonstration baseline; neither version
is approved for production use.
