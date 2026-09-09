# Kronosight Prediction Market Agent Guide

Kronosight is an unaudited, Sepolia-only prediction-market demonstration built
with Next.js/strict TypeScript, wagmi/viem, and Solidity. V4 is the deployed
product baseline: it preserves native ETH and allowlisted ERC-20
collateral, the sell-only peer-to-peer order book, and pull settlement while
adding topic-specific reputation and a separately displayed
reputation-weighted forecast signal. Requirement 5 now means
**reputation-weighted resolution voting**, which V4 does not provide; implement
that revised requirement only in separately versioned V5 or later contracts.
V6 accelerated V5's four lifecycle periods to ten minutes, but its immutable
Sepolia deployment failed live voting because nested V4-to-V5 credentials were
not visible. Its three markets are fully cancelled and settled. V7 is now deployed: it reads V5 through its legacy-aware accessor, retains the
four ten-minute periods, and completed its full three-market live matrix with
all liabilities settled. V1.1 through V6 remain immutable,
supported deployments whose markets and liabilities must stay accessible and
must never be reinterpreted or migrated.

## Invariants

- Never loop over bettors or orders. Claims, refunds, creator remainders, and
  seller proceeds are pull payments.
- Trading ends exactly at `closeTime`; resolution starts at `resolutionTime`.
- Only the named arbitrator resolves. Anyone may cancel after the applicable
  resolution grace period.
- One winning share redeems for one smallest collateral unit. Round quotes in
  favor of pool solvency.
- Secondary sales transfer already-issued shares and their deterministic basis;
  they never create redemption liability.
- V4 reputation is topic-specific, uses current net exposure, freezes when
  trading closes, and never changes shares, quotes, collateral, or payouts.
- V5 resolution uses an established-participant commit-reveal vote, topic
  reputation and net stake for weight, quorum and per-voter influence caps, a
  dispute window, arbitrator fallback only for disputes, and permissionless
  cancellation if resolution stalls.
- V5 reputation may influence which outcome resolves, but never the number of
  shares, collateral solvency, or the payout per winning share.
- Keep every contract version, ABI, factory configuration, position, and
  liability separate. Never migrate or reinterpret deployed state.
- Never commit secrets. Writes target Sepolia, and configuration comes from
  environment variables. A browser-visible RPC URL must be credential-free.
- Do not broadcast a deployment without a read-only preflight, explicit
  authorization, and a maximum aggregate Sepolia-ETH spend.

## Commands

- `npm run dev` — run the web app
- `npm run format:check` — check repository formatting
- `npm run lint` — lint TypeScript
- `npm run typecheck` — TypeScript validation
- `npm run test` — frontend tests
- `npm run build` — production build
- `npm run contracts:compile` — compile Solidity with the pinned Foundry and solc toolchain
- `npm run contracts:test` — run all Solidity unit and fuzz tests, including historical regressions
- `bash scripts/forge.sh script script/DeployV4.s.sol:DeployV4 --rpc-url "$SEPOLIA_RPC_URL"` — read-only V4 deployment preflight
- `bash scripts/forge.sh script script/DeployV5.s.sol:DeployV5 --rpc-url "$SEPOLIA_RPC_URL"` — read-only V5 deployment preflight
- `bash scripts/forge.sh script script/DeployV7.s.sol:DeployV7 --rpc-url "$SEPOLIA_RPC_URL"` — read-only V7 deployment preflight

## Branch policy

- The repository has exactly two branches: `main` and `work`.
- Make every implementation and documentation change on `work`, then merge
  `work` into `main` through a pull request.
- Do not create feature, Codex, release, or any other additional branch.
- After a merge, continue future work on the existing `work` branch by first
  synchronizing it with `main`.

Use custom Solidity errors, checks-effects-interactions, reentrancy protection
for external asset transfers, accessible HTML, strict TypeScript, and minimal
dependencies. Update `README.md` and the relevant deployment report whenever
setup, behavior, version support, or public deployment metadata changes.
