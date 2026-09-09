# Kronosight Prediction Market

Kronosight is an unaudited, Sepolia-only Ethereum prediction market demonstration. The deployed V4 baseline supports topic-tagged native-ETH and ERC-20 markets, primary purchases, a sell-only order book, and a reputation-weighted forecast signal. Requirement 5 has since been redefined as **reputation-weighted resolution voting**: the separately deployed V5 candidate adds an actual commit-reveal vote whose outcome resolves the market. V4 remains deployed and supported but does not satisfy the revised voting requirement. In V5–V7, reputation may influence which outcome wins but never changes collateralization or the rule that each winning share redeems for one smallest collateral unit.

**Current objective:** validate V7, the separately versioned successor that
retains V6's ten-minute lifecycle and fixes nested V4-to-V5 credential inheritance
by reading V5's legacy-aware accessor. V6 remains immutable and inspection-only.
After local checks, V7 requires a read-only Sepolia preflight and new explicit
broadcast authorization before its full three-market live matrix.

See [PREREQUISITES.md](PREREQUISITES.md) for the complete software, wallet, Sepolia, environment, and dependency checklist.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure `.env.local` without committing it:

```dotenv
NEXT_PUBLIC_FACTORY_ADDRESS=0xaCBbddeB46D9D973Ea0Ac15fd55BE862023CB144,0x3864F1Cc752a428167C86840B1E139F2e51998Bf
NEXT_PUBLIC_V2_FACTORY_ADDRESS=0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E
NEXT_PUBLIC_V3_FACTORY_ADDRESS=0xB60cEb9a8393E3E8e5876f58bEc4f2Fa3E893b64
NEXT_PUBLIC_V4_FACTORY_ADDRESS=0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2
NEXT_PUBLIC_V5_FACTORY_ADDRESS=0x3Fa9dBe06aCF6027F7A159c327869bd012dB8204
NEXT_PUBLIC_V6_FACTORY_ADDRESS=
NEXT_PUBLIC_V7_FACTORY_ADDRESS=
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://your-credential-free-sepolia-rpc.example
SEPOLIA_RPC_URL=https://your-sepolia-rpc.example
DEPLOYER_PRIVATE_KEY=your_dedicated_sepolia_deployer_key
CREATOR_PRIVATE_KEY=your_dedicated_sepolia_creator_key
ARBITRATOR_PRIVATE_KEY=your_dedicated_sepolia_arbitrator_key
PARTICIPANT_ONE_PRIVATE_KEY=your_first_sepolia_participant_key
PARTICIPANT_TWO_PRIVATE_KEY=your_second_sepolia_participant_key
V4_REPUTATION_REGISTRY=0x9999aCa3215a4E3a3E196c875f557FF389e325Fa
V5_REPUTATION_REGISTRY=0xC0D159E4deB11175d78B5D4303F87CD2C2D38085
```

## Development guides

- [Cursor Cloud Agent setup](docs/cursor-cloud-agent.md)
- [Frontend behavior and configuration](docs/frontend.md)
- [Historical Sepolia deployment reports](docs/deployments/README.md)

## Repository branch policy

The repository must contain exactly two branches: `main` and `work`. Make all
implementation and documentation changes on the existing `work` branch and
merge them into `main` through a pull request. Do not create feature, Codex,
release, or other temporary branches. After each merge, synchronize `work` with
`main` before starting the next change.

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
# V3 preflight; add --broadcast only after explicit spending authorization:
bash scripts/forge.sh script script/DeployV3.s.sol:DeployV3 --rpc-url "$SEPOLIA_RPC_URL"
# V4 preflight; deploys the registry, kSGD token, factory, and configuration:
bash scripts/forge.sh script script/DeployV4.s.sol:DeployV4 --rpc-url "$SEPOLIA_RPC_URL"
# After checking the V4 preflight and obtaining explicit spending authorization:
bash scripts/forge.sh script script/DeployV4.s.sol:DeployV4 --rpc-url "$SEPOLIA_RPC_URL" --broadcast
# V5 read-only preflight; the deployed address is recorded below:
bash scripts/forge.sh script script/DeployV5.s.sol:DeployV5 --rpc-url "$SEPOLIA_RPC_URL"
# Historical V5 live-test setup preflight. This one-shot script has already
# created the three documented markets and MUST NOT be broadcast again:
bash scripts/forge.sh script script/LiveTestV5Setup.s.sol:LiveTestV5Setup --rpc-url "$SEPOLIA_RPC_URL"
# V7 read-only deployment preflight; broadcasting requires separate authorization:
bash scripts/forge.sh script script/DeployV7.s.sol:DeployV7 --rpc-url "$SEPOLIA_RPC_URL"
```

Only source an `.env.local` file that you created and control because sourcing executes shell syntax. `set -a` exports the file's assignments without printing them so Forge can read `SEPOLIA_RPC_URL` and the role-specific private-key variables; repeat this loading step in each new deployment shell. Every versioned deployment script reads `DEPLOYER_PRIVATE_KEY`, while live testing uses the separately configured creator, arbitrator, and participant keys. The scripts never print those values. A command without `--broadcast` is the required read-only preflight. Broadcasting always requires separate explicit authorization and a maximum aggregate Sepolia-ETH spend. A broadcast writes Foundry's public receipt under `contracts/broadcast/` (ignored by Git). Add each verified factory to its matching version variable, newest first, and never remove a factory that owns liabilities. Restart the frontend and verify that it labels and loads markets from every configured version. The existing V4 deployment addresses and evidence are recorded in the [V4 Sepolia report](docs/deployments/sepolia-v4.md).

Run all local checks before deployment:

```bash
npm run lint
npm run typecheck
npm run test
npm run contracts:test
npm run build
```

## Demonstration sequence

1. Configure all deployed factory addresses above, start the app, connect a dedicated test wallet, and use the network prompt to switch to Sepolia. Confirm that V1.1–V5 markets remain discoverable and version-labelled. V5 live voting validation remains pending, so do not treat its deployment as production-ready.
2. To demonstrate the revised requirement locally, configure a V5 factory, choose Politics, Sports, Economics, or Technology, and create a market with two to eight unique outcomes, future close and resolution timestamps, an independent dispute arbitrator, and either test-ETH or allowlisted kSGD liquidity. Approve the V5 factory first when using kSGD.
3. Open the V5 market from separate participant wallets. Request primary quotes, approve the market for token purchases when applicable, buy opposing outcomes, and confirm that shares, collateral-derived probabilities, and the separately labelled reputation-weighted forecast update.
4. From a holder, create a fixed-price sell order that expires by `closeTime`; fill it partially or completely from another wallet, withdraw seller proceeds, and verify that shares and V4 net-exposure influence move to the buyer without creating new redemption liability.
5. Confirm primary purchases and order fills stop at `closeTime` and that the reputation-weighted signal freezes. Recover any remaining order escrow after the trading boundary.
6. On V4, the nominated arbitrator still resolves after `resolutionTime`; V4's forecast signal is not a resolution vote. On V5, established participants with net exposure commit a salted outcome during the one-day commit period, reveal during the following day, and let anyone tally after the 30% quorum is met. Each voter is capped at 20% of total market voting weight, so one wallet cannot satisfy quorum alone.
7. Leave the V5 provisional result undisputed for one day and finalize it permissionlessly, or have a revealing voter dispute it and the independent arbitrator select the final outcome. If voting cannot resolve, permissionless cancellation becomes available after all voting, dispute, and grace windows.
8. After resolution, finalize eligible topic-reputation observations, claim winner payouts, withdraw seller proceeds, and claim the creator remainder through separate pull-payment actions. On cancellation, claim holder refunds and creator remainder separately.
9. Record public factory, registry, token, market, and transaction links from Sepolia Etherscan. Never reuse real-value wallets or expose authenticated RPC credentials.

## V2 roadmap: fully on-chain order book

V2 satisfies the position-exit requirement with a fully on-chain peer-to-peer order book, not AMM sell-back. A seller escrows existing outcome shares in a fixed-price order stored by ID in the market contract. A buyer fills a specified order directly, with support for partial fills, seller cancellation, expiry no later than the trading deadline, and protection against stale or changed orders. The contract does not iterate over orders or bettors to find matches.

Order creation, fills, cancellations, and escrow recovery emit sufficient events for the frontend to reconstruct the active book from bounded Sepolia log scans and then confirm current contract state. No database is required for correctness. A future indexer may cache public order data for faster discovery, but contract storage remains authoritative and all fills, cancellations, ownership changes, and settlement rights are enforced on-chain.

Buyer payments accrue as fee-free, seller-specific pull payments rather than being pushed during a fill. A proportional per-outcome cancellation cost basis moves with every fill so a cancellation refund follows the current holder. Secondary trades transfer only shares that were already issued, cannot create additional redemption liability, and stop exactly at `closeTime`. Unfilled escrowed shares remain recoverable after trading closes. V2 uses separately versioned contracts, factory configuration, and ABIs so existing V1.1 and V1.2 markets and liabilities remain unchanged and accessible.

## Cumulative version policy

Kronosight versions are cumulative product baselines, not mutable upgrades: **V1.2 = A**, **V2 = A + B**, **V3 = A + B + C**, **V4 = A + B + C + the original forecasting interpretation**, and **V5 = V4 + the revised voting requirement**. Every new version preserves the preceding financial and safety behavior. Separate immutable deployments remain necessary for rollback and liability isolation; cumulative functionality does not permit moving positions or collateral between versions.

- V1.1 and V1.2 provide the native-ETH primary market, with seven-day and one-hour cancellation grace periods respectively. V1.2 is the V1-family baseline carried into V2.
- V2 retains all V1.2 behavior and adds the sell-only peer-to-peer order book.
- V3 retains native-ETH markets and the complete V2 order book while adding supported ERC-20 collateral as an additional per-market option.
- V4 retains every V3 market, trading, collateral, order-book, lifecycle, and settlement capability while adding topic-specific reputation and reputation-weighted signals.
- V5 retains V4 and replaces direct normal resolution with reputation-weighted commit-reveal voting. V4 remains historical and must never be relabelled as satisfying the revised Requirement 5.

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

V4 is an independently deployed extension of V3. It preserves native and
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
eligible observation after resolution. The verified Sepolia deployment uses
factory `0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2`, registry
`0x9999aCa3215a4E3a3E196c875f557FF389e325Fa`, and kSGD token
`0x5238813439963FdafeF1A5eb18C722CD8De72140`; configure the factory through
`NEXT_PUBLIC_V4_FACTORY_ADDRESS` while retaining every V1–V3 factory.

The initial topics are politics, sports, economics, and technology. Reproduce the
required read-only deployment preflight with:

```bash
bash scripts/forge.sh script script/DeployV4.s.sol:DeployV4 --rpc-url "$SEPOLIA_RPC_URL"
```

The command intentionally omits `--broadcast`. The public V4 deployment and live
test are complete; any additional deployment is a distinct operation and still
requires explicit authorization and a maximum Sepolia ETH spend before adding
`--broadcast`.

Use dedicated Sepolia-only wallets. Never use or commit a wallet that controls real assets. `SEPOLIA_RPC_URL` and the role-specific `*_PRIVATE_KEY` variables are consumed only by deployment and live-test tooling; browser-accessible configuration must use the `NEXT_PUBLIC_` variables. `NEXT_PUBLIC_SEPOLIA_RPC_URL` is optional and must only contain a credential-free public endpoint because Next.js embeds it in browser code.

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

## V5 reputation-weighted resolution voting

The revised Requirement 5 is implemented in separately versioned V5 contracts;
it does not mutate or reinterpret deployed V4 markets. V5 retains V4 trading,
collateral, forecasting, reputation updates, and pull settlement, but replaces
ordinary arbitrator resolution with this state machine:

1. **Commit (one day):** an eligible voter submits
   `keccak256(abi.encode(market, voter, outcome, salt))`. A replacement commit is
   allowed before the window closes. The voter must preserve the 32-byte salt.
2. **Reveal (one day):** the voter publishes the outcome and salt. A valid reveal
   receives the participant's frozen reputation-weighted net exposure: each
   position portion retains the topic-score snapshot taken when it was acquired.
   The same frozen snapshot basis is used for individual weights, the 20% cap,
   and the total against which quorum is measured.
3. **Tally:** anyone may tally when revealed capped weight reaches the 30% quorum,
   which cannot be met by one capped voter. The leading outcome must be unique; a
   tie or insufficient quorum cannot resolve financial liabilities.
4. **Dispute (one day):** a voter who revealed may challenge the provisional
   outcome. An undisputed result becomes permissionlessly final after the window;
   the nominated independent arbitrator chooses the outcome only when disputed.
5. **Liveness fallback:** if voting or dispute resolution stalls, anyone may
   cancel after the commit, reveal, dispute, and one-hour grace periods. Refunds
   remain based on current-holder cost basis.

Only non-creator, non-arbitrator participants with net signal basis, at least
five prior resolved forecasts, and at least `5e18` normalized evidence in the
market topic are eligible. Topic isolation,
the evidence threshold, economic exposure, commit-reveal secrecy, quorum, and the
20% individual cap raise the cost of Sybil and copying attacks; they do not prove
one-human-one-account identity. V5 therefore remains an unaudited Sepolia-only
candidate whose public live voting matrix is pending. Configure the deployed factory through
`NEXT_PUBLIC_V5_FACTORY_ADDRESS`; when present, it becomes the default creation
factory while every V1–V4 factory remains discoverable.

The V5 registry reads an account's existing score, evidence, and observation
count from the immutable V4 registry until that account receives its first V5
update; it then stores the cumulative state locally. Set
`V4_REPUTATION_REGISTRY` to the verified V4 registry for deployment so established
history is not reset. This is a read-only continuity mechanism, not a migration
of V4 markets or liabilities.

The public V5 live-test setup created an undisputed native-ETH voting market at
`0xCdAfe1db90100240b7Cd4246E8CF7dE86f7cF3E6`, a disputed kSGD voting market at
`0x190df47Eb7Bc44D269cd32131F7e222770E0901F`, and a stalled-vote cancellation
market at `0x06Ff9cd590e174b733CeB3D2b9E93EaB1Fb3381c`. The setup script is retained
only as an auditable record and must not be broadcast again. Continue the
multi-day lifecycle from those existing markets; see the
[V5 deployment report](docs/deployments/sepolia-v5.md) for timestamps, spending,
and current status.

## V6 accelerated voting candidate — failed live validation

V6 is a separately versioned local candidate that preserves V5's financial,
order-book, collateral, reputation, voting, dispute, and pull-settlement rules.
It changes `VERSION()` to `6` and shortens the commit, reveal, dispute, and
cancellation-grace periods to ten minutes each so all three live-test paths can
finish in approximately one hour. Its registry reads the immutable V5 registry
as its legacy reputation source; this is credential continuity, not migration
of V5 markets or liabilities. V6 was deployed independently to Sepolia from commit
`dd33759891e191acb39dc801ecb645d300acbc51`, but live validation found that its
registry cannot carry credentials through the nested V4-to-V5 legacy path. No
vote was broadcast; all three markets were cancelled and fully settled with
zero residual collateral. V6 remains disabled, and any correction must use a
separately versioned successor.

The historical local matrix is recorded in
[`docs/testing/v6-local.md`](docs/testing/v6-local.md), and the public failure and
complete settlement evidence are recorded in
[`docs/deployments/sepolia-v6.md`](docs/deployments/sepolia-v6.md).
`NEXT_PUBLIC_V6_FACTORY_ADDRESS` must remain empty in normal configuration so
the failed deployment cannot receive new markets. Its address may be configured
temporarily only for read-only inspection of the historical markets.

## Sepolia deployment reports

Public addresses, lifecycle results, spend accounting, screenshots, and transaction manifests are maintained separately:

- [V1.1 and V1.2](docs/deployments/sepolia-v1.md)
- [V2](docs/deployments/sepolia-v2.md)
- [V3](docs/deployments/sepolia-v3.md)
- [V4](docs/deployments/sepolia-v4.md)
- [V5](docs/deployments/sepolia-v5.md)
- [V6](docs/deployments/sepolia-v6.md)

## Known limitations

Kronosight is an unaudited student-project MVP for Sepolia only. Deployed V1.1 and V1.2 markets have no selling or transferable shares; the separately versioned V2 adds only sell-side order-book transfers. V3 adds native-ETH and allowlisted ERC-20 collateral and is deployed separately on Sepolia. Deployed V1–V4 have no decentralized resolution vote. V4 topic reputation is only a forecasting signal and never changes financial payouts. The deployed V5 candidate adds voting but remains disabled by default pending live validation; it still relies on its named arbitrator for disputed results and does not establish real-world identity. The fixed-product, token-transfer, order-book, voting, and long-running economic behavior require independent review before any use beyond a testnet demonstration.

The local contract suite exercises full-precision quote arithmetic, pull-payment claim ordering, rejected ETH transfers, and malicious re-entrant claim attempts. These tests improve demonstration confidence but do not constitute an audit.

Never use a wallet holding real funds for development. Sepolia ETH and kSGD have no monetary value. V1.1 and V1.2 exclude selling shares, and V2 should be enabled only with its separately configured factory address. Deployed V1.1, V1.2, and V2 markets use ETH collateral; the separately deployed V3 adds allowlisted ERC-20 collateral. V1–V3 exclude reputation weighting; V4 adds a separate topic-weighted forecast signal; deployed V5 adds resolution voting with an arbitrated dispute fallback but remains disabled by default pending live validation. All versions exclude protocol fees.
