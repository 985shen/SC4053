# CrowdCast — Compact AI-Agent Handoff

## Project and current objective

CrowdCast is an unaudited, Sepolia-only prediction-market MVP built with Next.js,
React, strict TypeScript, wagmi/viem, TanStack Query, Solidity 0.8.24, Foundry,
Vitest, Testing Library, ESLint, and Prettier. It uses Sepolia test ETH only and
must never be treated as production- or mainnet-ready.

Requirements 1 and 2 are implemented. The next operational objective is to
deploy the existing V1 `PredictionMarketFactory` to live Sepolia and validate
the complete Requirements 1 and 2 lifecycle through a locally hosted frontend.
Do not implement requirements 3–5 as part of that deployment task.

## Implemented functionality

- Browse demonstration markets when no factory is configured, or discover live
  markets through a configured Sepolia factory.
- Filter markets as open or closed and inspect lifecycle status, outcomes,
  probabilities, timestamps, collateral, volume, bet count, wallet positions,
  and purchase history reconstructed from `SharesBought` logs.
- Create markets with a question, description, two to eight unique outcomes,
  future close and resolution times, positive ETH liquidity, and a creator-
  independent arbitrator.
- Buy outcome shares using variable ETH amounts, quote gating, and three-percent
  slippage protection.
- Resolve as the nominated arbitrator, cancel unresolved markets after the
  seven-day grace period, and claim winner payouts, cancellation refunds, and
  creator remainders through pull payments.
- Use injected wallets without WalletConnect configuration. WalletConnect is
  optional, wrong-network writes are blocked, and all writes target Sepolia.

PR #11 was merged at commit `036042812e9f05ee629012f5c238e6931e2747fe`
with live Open/Closed filtering, lifecycle metadata, probabilities, exact
deadline refreshes, market-wide event history, and a bounded backward event-log
scanner in `lib/event-logs.ts`.

## Non-negotiable invariants

- Never iterate over bettors; keep settlement pull-based.
- Trading ends exactly at `closeTime`; resolution begins at `resolutionTime`.
- Only the nominated arbitrator resolves.
- Anyone may cancel an unresolved market after the seven-day grace period.
- Creator and arbitrator remain independent.
- One winning share redeems for one wei.
- Quote rounding favors pool solvency.
- Use custom Solidity errors and checks-effects-interactions.
- Preserve strict TypeScript, accessible HTML, and minimal dependencies.
- Pin writes to Sepolia and load configuration from environment variables.
- Never print, hardcode, persist, or commit secrets.
- Update `README.md` whenever setup or behavior changes.
- V1 contracts are immutable deployments without a proxy. Never alter, replace,
  or abandon active V1 liabilities. Future deferred features belong in versioned
  contracts such as `PredictionMarketV2` and `PredictionMarketFactoryV2`.

## Deferred requirements

- Requirement 3: selling or secondary markets.
- Requirement 4: ERC-20 collateral.
- Requirement 5: topic-specific reputation-weighted forecasting.

For a future V2, AMM sell-back is likely smaller than a peer-to-peer order book.
ERC-20 work should start with a known Sepolia test token or controlled mock.
Reputation must remain separate from collateralized financial probability and
must never mint uncollateralized redeemable shares.

## Security state

An RPC credential and five disposable Sepolia private keys were pasted into the
conversation. Do not reproduce their values in chat, commands, logs, files, PRs,
or commits. The user chose to continue with those exposed disposable wallets,
despite a recommendation to rotate them. Treat them as compromised and ensure
they never hold mainnet funds or valuable assets.

The intended secret-manager variables are:

- `SEPOLIA_RPC_URL`
- `DEPLOYER_PRIVATE_KEY`
- `CREATOR_PRIVATE_KEY`
- `ARBITRATOR_PRIVATE_KEY`
- `PARTICIPANT_ONE_PRIVATE_KEY`
- `PARTICIPANT_TWO_PRIVATE_KEY`

The most recent safe presence checks found all six variables missing from both
login and non-login command environments, even after the user said they had
added them. The workspace likely needs to be restarted or rebuilt before they
will be injected. Never ask the user to paste their values again and never run
unrestricted `env`, `set`, or `printenv` commands.

The deployment script expects `PRIVATE_KEY`, not `DEPLOYER_PRIVATE_KEY`. Map it
only in process memory after secrets become available:

```bash
export PRIVATE_KEY="0x${DEPLOYER_PRIVATE_KEY#0x}"
```

No signed transactions are currently authorized. The user selected a read-only
preflight first. After reporting public addresses, balances, network fees, and
an estimated per-wallet budget, obtain explicit authorization and a maximum
test-ETH spend before broadcasting anything.

## Repository and environment state at handoff

- Repository path: `/workspace/SC4053`.
- The checkout began on local branch `work` at merge commit `0360428`.
- No Git remote was configured, so `git fetch origin --prune` and direct GitHub
  operations cannot work until a remote or PR integration is supplied.
- `node_modules` was initially absent, then `npm ci` completed successfully.
- The complete local validation suite passed while preparing this handoff: 8
  frontend test files and 27 tests passed, 23 Solidity tests passed, and the
  production build succeeded. Foundry emitted only its existing informational
  `block.timestamp` notices.
- Sepolia RPC connectivity was previously confirmed with `eth_chainId` returning
  `0xaa36a7` (decimal `11155111`), but the credential was exposed and should not
  be copied into future output.
- The user selected a local frontend smoke test rather than Vercel or another
  public frontend host.

## Required pre-deployment workflow

1. Restart or rebuild the execution environment so secret-manager variables are
   visible, then check only whether each required variable is configured.
2. If a Git remote becomes available, synchronize from `origin/main` and work on
   a focused branch. Do not continue new feature development on an old merged
   branch.
3. Run `npm ci`.
4. Inspect all applicable `AGENTS.md` files.
5. Confirm the repository tracks no secret, credentialed URL, or `.env.local`.
6. Run the complete validation suite:

   ```bash
   npm run format:check
   npm run lint
   npm run typecheck
   npm run test
   npm run contracts:compile
   npm run contracts:test
   npm run build
   ```

7. Perform the authorized read-only preflight:
   - Require chain ID `0xaa36a7`.
   - Derive and report only each wallet's public address.
   - Read each wallet's Sepolia ETH balance.
   - Read current fees and estimate the minimum full-test budget.
   - Recommend allocations for deployer, creator, arbitrator, and participants.
8. Stop and obtain explicit authorization plus a maximum spend before signing.

## Deployment and verification plan

Once explicitly authorized, deploy with the repository's pinned toolchain:

```bash
bash scripts/forge.sh script \
  script/Deploy.s.sol:Deploy \
  --rpc-url "$SEPOLIA_RPC_URL" \
  --broadcast
```

Do not report `NEXT_PUBLIC_FACTORY_ADDRESS` until all of these pass:

- Successful deployment receipt on chain ID `11155111`.
- Non-empty bytecode at the resulting factory address.
- ABI-compatible `marketCount()` and `allMarkets()` calls.
- Expected source commit and public deployment metadata recorded.

Configure the verified address as `NEXT_PUBLIC_FACTORY_ADDRESS`, restart the
local frontend, and verify factory-backed discovery. Leaving
`NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` blank is valid; injected wallets must
still work.

## Requirements 1 and 2 live test

Use independent creator, arbitrator, and participant wallets and conserve their
limited Sepolia ETH. Prefer two-outcome markets, minimal meaningful liquidity,
and small purchases while reserving enough gas for settlement.

### Happy-path market

1. Confirm the app is labeled Sepolia/test ETH and wrong-network writes are
   blocked.
2. Exercise client-side creation validation, then create a valid live market.
3. Confirm factory discovery, card metadata, probabilities, dates, collateral,
   and zero initial bet count.
4. Buy different outcomes from separate participants using quote previews and
   slippage protection.
5. After each receipt, confirm probability, collateral, volume, bet count,
   wallet positions, chronological purchase history, and Etherscan links.
6. Confirm buying stops exactly at `closeTime`.
7. Confirm early and non-arbitrator resolution simulations fail.
8. After `resolutionTime`, resolve from the nominated arbitrator wallet.
9. Claim from a winning participant and claim the creator remainder.
10. Confirm repeat claims fail.

### Cancellation market

Create a separate market early, buy shares, and intentionally leave it
unresolved. Record the earliest cancellation time. Do not shorten the production
grace period. After the full seven days, cancel from any wallet, have each
participant pull their own refund, have the creator claim the remainder, and
confirm repeat claims fail.

## Public evidence and completion

Record only public metadata: chain ID, source commit, factory and market
addresses, wallet public addresses, transaction hashes, blocks, timestamps,
Etherscan links, frontend screenshots, verification status, and a
requirement-by-requirement result table. Never record secrets or credentialed
RPC endpoints.

If setup, behavior, or public deployment metadata changes, update `README.md`.
Run the full validation suite again, confirm no secrets are tracked, commit on a
focused branch, and create or update the pull request. Do not create a PR when no
repository files changed.
