# Kronosight Prediction Market

Kronosight is a Sepolia-first Ethereum prediction market demonstration. Anyone can create a multi-outcome market, provide initial liquidity, buy outcome shares, inspect implied probabilities, and nominate a wallet that resolves the result. Winning shares redeem for test ETH.

See [PREREQUISITES.md](PREREQUISITES.md) for the complete software, wallet, Sepolia, environment, and dependency checklist.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure `.env.local` without committing it:

```dotenv
NEXT_PUBLIC_FACTORY_ADDRESS=0xReplacementFactoryAddress,0xOriginalFactoryAddress
NEXT_PUBLIC_V2_FACTORY_ADDRESS=0xV2FactoryAddress
NEXT_PUBLIC_V3_FACTORY_ADDRESS=0xV3FactoryAddress
NEXT_PUBLIC_V4_FACTORY_ADDRESS=0xV4FactoryAddress
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://your-credential-free-sepolia-rpc.example
SEPOLIA_RPC_URL=https://your-sepolia-rpc.example
PRIVATE_KEY=your_dedicated_sepolia_deployer_key
```

## Development guides

- [Cursor Cloud Agent setup](docs/cursor-cloud-agent.md)
- [Frontend behavior and configuration](docs/frontend.md)
- [Historical Sepolia deployment reports](docs/deployments/README.md)

## Contracts

Contracts live in `contracts/src`. The npm-installed Foundry binary and pinned Solidity compiler can be used with:

```bash
npm run contracts:compile
npm run contracts:test
set -a
source .env.local
set +a
bash scripts/forge.sh script script/Deploy.s.sol:Deploy --rpc-url "$SEPOLIA_RPC_URL" --broadcast
# V2 only, after a separate preflight and explicit spending authorization:
bash scripts/forge.sh script script/DeployV2.s.sol:DeployV2 --rpc-url "$SEPOLIA_RPC_URL" --broadcast
```

Only source an `.env.local` file that you created and control because sourcing executes shell syntax. `set -a` exports the file's assignments without printing them so Forge can read `SEPOLIA_RPC_URL` and `PRIVATE_KEY`; repeat this loading step in each new deployment shell. The deployment scripts read `PRIVATE_KEY` directly from the environment and never print it. Each command prints its public factory address and writes Foundry's public broadcast receipt under `contracts/broadcast/` (ignored by Git). After an authorized V1-family deployment, prepend its factory to `NEXT_PUBLIC_FACTORY_ADDRESS`; after an authorized V2 deployment, prepend its factory to `NEXT_PUBLIC_V2_FACTORY_ADDRESS`. Never remove a factory that still owns liabilities. Restart the frontend and verify that the home page labels and loads markets from every configured factory version.

Run all local checks before deployment:

```bash
npm run lint
npm run typecheck
npm run test
npm run contracts:test
npm run build
```

## Demonstration sequence

1. Connect a dedicated wallet and use the network prompt to switch to Sepolia.
2. Create a market with two to eight unique outcomes, future close and resolution timestamps, an independent arbitrator, and test-ETH liquidity.
3. Open the new live market, request quotes for variable ETH amounts, and purchase outcomes from separate test wallets. Confirm that shares and implied probabilities update after confirmation.
4. Confirm purchases stop at the trading deadline. After the resolution timestamp, connect the nominated arbitrator and resolve one outcome.
5. Connect a winning participant to claim winning shares, then connect the creator to claim the remaining liquidity using the separate creator action.
6. For cancellation testing on V1.2, leave another market unresolved until one hour after its resolution timestamp, cancel it from any wallet, then claim participant refunds and the creator remainder separately.
7. Record the factory, market, and transaction links from Sepolia Etherscan for the walkthrough.

## V2 roadmap: fully on-chain order book

V2 satisfies the position-exit requirement with a fully on-chain peer-to-peer order book, not AMM sell-back. A seller escrows existing outcome shares in a fixed-price order stored by ID in the market contract. A buyer fills a specified order directly, with support for partial fills, seller cancellation, expiry no later than the trading deadline, and protection against stale or changed orders. The contract does not iterate over orders or bettors to find matches.

Order creation, fills, cancellations, and escrow recovery emit sufficient events for the frontend to reconstruct the active book from bounded Sepolia log scans and then confirm current contract state. No database is required for correctness. A future indexer may cache public order data for faster discovery, but contract storage remains authoritative and all fills, cancellations, ownership changes, and settlement rights are enforced on-chain.

Buyer payments accrue as fee-free, seller-specific pull payments rather than being pushed during a fill. A proportional per-outcome cancellation cost basis moves with every fill so a cancellation refund follows the current holder. Secondary trades transfer only shares that were already issued, cannot create additional redemption liability, and stop exactly at `closeTime`. Unfilled escrowed shares remain recoverable after trading closes. V2 uses separately versioned contracts, factory configuration, and ABIs so existing V1.1 and V1.2 markets and liabilities remain unchanged and accessible.

## Cumulative version policy

Kronosight versions are cumulative product baselines, not isolated feature demonstrations: **V1.2 = A**, **V2 = A + B**, **V3 = A + B + C**, and **V4 = A + B + C + D**. Every new version must preserve all supported user-facing behavior and safety invariants of the immediately preceding version, then add its own requirement. Separate immutable deployments remain necessary for rollback and liability isolation; cumulative functionality does not permit moving positions or collateral between versions.

- V1.1 and V1.2 provide the native-ETH primary market, with seven-day and one-hour cancellation grace periods respectively. V1.2 is the V1-family baseline carried into V2.
- V2 retains all V1.2 behavior and adds the sell-only peer-to-peer order book.
- V3 must retain native-ETH markets and the complete V2 order book while adding supported ERC-20 collateral as an additional per-market option.
- V4 must retain every V3 market, trading, collateral, order-book, lifecycle, and settlement capability while adding topic-specific reputation and reputation-weighted signals.

A future version may remove prior behavior only through an explicit, separately approved requirement change with migration and fallback consequences documented before implementation. Its test suite must rerun the preceding version's behavioral matrix against the new implementation, plus tests for the new feature.

## V3 ERC-20 collateral

V3 uses a unified factory for native-ETH and allowlisted ERC-20 markets. Its
transferable owner manages the allowlist through a two-step ownership process;
disabling a token blocks only new markets and does not change existing market
liabilities. Token transfers must change contract and recipient balances by the
exact requested amount, so fee-on-transfer, rebasing, and otherwise non-standard
assets are unsupported. One winning share redeems for one smallest collateral
unit, and the interface formats amounts with each market's stored decimals.

The initial demonstration asset is **Kronosight Test SGD (kSGD)**, an
economically worthless six-decimal Sepolia test token with a fixed supply of
1,000,000 kSGD. It has no further minting, fees, pausing, blocklisting, rebasing,
or upgradeability and does not represent or redeem for real Singapore dollars.

Configure `NEXT_PUBLIC_V3_FACTORY_ADDRESS` to enable V3 discovery and creation
without removing any V1-family or V2 factory. Token-market creators approve the
V3 factory for initial liquidity; buyers approve the market for purchases and
order fills. Deploy only after a read-only preflight and explicit Sepolia-ETH
spending authorization:

![Kronosight V3 market creation with per-market collateral selection](docs/v3-create-ui.png)

```bash
bash scripts/forge.sh script script/DeployV3.s.sol:DeployV3 --rpc-url "$SEPOLIA_RPC_URL" --broadcast
```

## V4 topic reputation

V4 is an independently deployable extension of V3. It preserves native and
allowlisted ERC-20 collateral, the sell-only order book, and pull settlement,
while adding a separate reputation-weighted forecast signal. V4 is deployed
independently and must not replace or hide any configured V1–V3 factory.

Every V4 market has one immutable enabled topic. A new account begins with a
neutral `0.5e18` topic score. When a resolved participant's result is finalized,
the market converts their final net stake distribution into a multiclass Brier
observation. Evidence is normalized to 18 decimals and capped at `1,000e18` per
market; the registry rejects a second observation for the same market and
account. Scores are bounded below by `0.1e18`, and five distinct resolved
forecasts are required before the UI should describe a score as established.
Creator and arbitrator exposure cannot earn reputation. Finalization is
permissionless, one-time, and independent from financial claims, so resolution
never loops over bettors.

A purchase snapshots the buyer's current topic score for the acquired stake
basis. A secondary fill proportionally removes basis and weighted contribution
from the seller, then weights the transferred basis with the buyer's current
score. A final full exit transfers all rounding remainder, leaving no stale
seller influence. The resulting probabilities sum outcome contributions and
normalize them to `1e18`, falling back to equal weights when there is no
participation. This signal freezes when trading closes and never changes shares,
quotes, collateral, cancellation refunds, or redemption payouts.

The version-aware frontend discovers V4 factories alongside V1–V3, lets creators
choose one of the four enabled topics, supports both collateral modes and the
inherited order book, and labels the reputation-weighted forecast separately
from the collateral-derived market probability. Connected participants can view
their topic score and evidence state and permissionlessly finalize their own
eligible observation after resolution. Configure `NEXT_PUBLIC_V4_FACTORY_ADDRESS`
with the independently deployed factory only after its address is verified for the
target network.

The initial topics are politics, sports, economics, and technology. Deploy the
development suite with:

```bash
bash scripts/forge.sh script script/DeployV4.s.sol:DeployV4 --rpc-url "$SEPOLIA_RPC_URL"
```

Omit `--broadcast` for the required read-only preflight. No V4 deployment is
authorized by this documentation; obtain explicit authorization and a maximum
Sepolia ETH spend before broadcasting.

Use a dedicated Sepolia-only wallet. Never use or commit a wallet that controls real assets. `SEPOLIA_RPC_URL` and `PRIVATE_KEY` are consumed only by deployment tooling; browser-accessible configuration must use the `NEXT_PUBLIC_` variables. `NEXT_PUBLIC_SEPOLIA_RPC_URL` is optional and must only contain a credential-free public endpoint because Next.js embeds it in browser code.

### Local-only V4 validation

V4 can be validated without an RPC endpoint, private key, test ETH, or deployment.
The Foundry tests run against an in-process EVM and cover topic isolation and
administration, reputation bounds and evidence caps, native and token settlement,
disabled topics, fee-on-transfer rejection, signal freezing, secondary-transfer
rounding, and fuzzed influence conservation:

```bash
npm ci
npm run contracts:compile
npm run contracts:test -- --match-path test/PredictionMarketV4.t.sol
npm run contracts:test -- --match-path test/PredictionMarketV4Local.t.sol
```

`PredictionMarketV4Local.t.sol` runs the preserved order validation, self-fill
rejection, post-close escrow recovery, failed pull-payment restoration, and both
native and token resolution/cancellation paths directly against the V4 contracts.
The unfiltered contract command below additionally keeps every historical version's
own regression suite green; it is not a substitute for those V4-specific ports.
Run both contract layers and the frontend validation before considering V4 locally
releasable:

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run contracts:test
npm run build
```

These commands must not use `SEPOLIA_RPC_URL` or `--broadcast`. A developer who
needs a multi-transaction node smoke test may separately deploy to a disposable
localhost Anvil chain (chain ID `31337`) using only Anvil's generated accounts;
that smoke test is optional and does not replace the deterministic Foundry suite.

## Sepolia deployment reports

Public addresses, lifecycle results, spend accounting, screenshots, and transaction manifests are maintained separately:

- [V1.1 and V1.2](docs/deployments/sepolia-v1.md)
- [V2](docs/deployments/sepolia-v2.md)
- [V3](docs/deployments/sepolia-v3.md)
- [V4](docs/deployments/sepolia-v4.md)

## Known limitations

Kronosight is an unaudited student-project MVP for Sepolia only. Deployed V1.1 and V1.2 markets have no selling or transferable shares; the separately versioned V2 adds only sell-side order-book transfers. V3 adds native-ETH and allowlisted ERC-20 collateral and is deployed separately on Sepolia. The project has no protocol fees or decentralized dispute process. V4 topic reputation is an unaudited forecasting signal and never changes financial payouts. The fixed-product, token-transfer, and order-book arithmetic and long-running economic behavior require independent review before any use beyond a testnet demonstration.

The local contract suite exercises full-precision quote arithmetic, pull-payment claim ordering, rejected ETH transfers, and malicious re-entrant claim attempts. These tests improve demonstration confidence but do not constitute an audit.

Never use a wallet holding real funds for development. Sepolia ETH and kSGD have no monetary value. V1.1 and V1.2 exclude selling shares, and V2 should be enabled only with its separately configured factory address. Deployed V1.1, V1.2, and V2 markets use ETH collateral; the separately deployed V3 adds allowlisted ERC-20 collateral. V1–V3 exclude reputation weighting; V4 adds a separate topic-weighted forecast signal. All versions exclude protocol fees and decentralized disputes.
