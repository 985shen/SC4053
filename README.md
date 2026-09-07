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

### Cursor Cloud Agent

The repository-managed `.cursor/environment.json` prepares Cursor Cloud Agent environments automatically. Its install step runs `npm ci` and `npm run contracts:compile`, and its `dev` terminal starts `npm run dev` with the Next.js application exposed on port 3000. The first environment build requires internet access to download npm packages and the pinned Solidity compiler.

Cloud Agents start in the safe demo-catalog mode unless a V1-family or V2 factory address is supplied through the environment. Live Sepolia discovery and contract deployment still require the externally configured variables described above. Add secrets through the Cloud Agent environment settings; never place a private key, seed phrase, or credentialed RPC URL in `.cursor/environment.json` or any committed file.

Browser-injected wallets are always available. Set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` to a project ID from WalletConnect Cloud to additionally enable the WalletConnect QR-code option; when it is empty, the application omits WalletConnect without disabling injected wallets.
The frontend uses viem's default Sepolia transport when `NEXT_PUBLIC_SEPOLIA_RPC_URL` is empty. Set it to a credential-free public Sepolia endpoint if that default is unavailable in the local environment; never expose an authenticated RPC URL through a `NEXT_PUBLIC_` variable.
On narrow screens, the navigation condenses its brand and keeps both wallet choices in a single compact row; connection errors expand the navigation instead of overlapping page content.

Set `NEXT_PUBLIC_FACTORY_ADDRESS` to the comma-separated, newest-first V1-family factory list (V1.2 before V1.1) and `NEXT_PUBLIC_V2_FACTORY_ADDRESS` to the separately versioned V2 list. When V2 is configured, its first factory receives new market creation transactions; otherwise creation falls back to the first V1-family factory. The interface discovers markets from every configured factory and routes each market through its matching ABI so earlier liabilities remain accessible. Until a factory is configured, the interface keeps live actions disabled and clearly labels its sample catalog as demo data.

The configured factory address is validated before any RPC request. Contract-read failures show retryable error states instead of indefinite loading placeholders, and unknown demo-market IDs show a dedicated not-found page. All contract writes are pinned to Sepolia and remain disabled while the connected wallet is on another network.

Live market cards participate in the Open/Closed filters and show lifecycle status, outcome probabilities, trading and resolution dates, collateral, and total bet count. Cards move between the filters at the exact trading deadline. Market details also display cumulative trading volume, the connected wallet's available shares for every outcome, and a market-wide purchase history reconstructed from public `SharesBought` events using provider-friendly bounded block ranges, with links to the Sepolia transactions. V2 pages additionally show escrowed shares and reconstruct sell orders from public events before confirming their current contract state. Participant settlement remains pull-based; displaying events does not require storing or iterating over a bettor list in the contract.

Market creation validates unique non-empty outcomes, future ordered timestamps, positive liquidity, and an arbitrator address independent from the creator before requesting a transaction. The contract independently enforces the creator/arbitrator separation. Multi-outcome probabilities are normalized to exactly 100% at contract precision and displayed with two decimal places.

Lifecycle actions are shown only when their on-chain timing and wallet requirements are satisfied: arbitrator resolution after the resolution timestamp, public cancellation after the grace period, and settlement claims only for wallets with available funds.
Open market pages automatically refresh their time-dependent controls as trading, resolution, and cancellation boundaries pass; a manual reload is not required.

Creators see a separate settlement action after resolution or cancellation to recover liquidity remaining after participant liabilities are reserved. Participant payout/refund claims and creator remainder claims are independent pull payments.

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

## Sepolia V1.1 deployment — seven-day grace period

The immutable V1.1 contracts from source commit `6f817ad4ab1bfe45a4301e1fd2077b23cec2314a` use a seven-day cancellation grace period and were deployed and exercised on Sepolia on September 3, 2026. This is an unaudited testnet demonstration, not a production deployment.

- Factory: [`0x3864F1Cc752a428167C86840B1E139F2e51998Bf`](https://sepolia.etherscan.io/address/0x3864F1Cc752a428167C86840B1E139F2e51998Bf)
- Deployment transaction: [`0xb3d643738e7191ac027f71417c8d8f3916c6148c0241b577290bb4effdc586e6`](https://sepolia.etherscan.io/tx/0xb3d643738e7191ac027f71417c8d8f3916c6148c0241b577290bb4effdc586e6)
- Resolved happy-path market: [`0x6315051406ED1980031bFa08e2502bB217164994`](https://sepolia.etherscan.io/address/0x6315051406ED1980031bFa08e2502bB217164994)
- Pending cancellation-path market: [`0x2d2117CacB8223fF3a0780D320Ef6E4687B26dE7`](https://sepolia.etherscan.io/address/0x2d2117CacB8223fF3a0780D320Ef6E4687B26dE7)

![Locally hosted Kronosight frontend in its safe demo-catalog mode](docs/sepolia-deployment.png)

The factory deployment receipt succeeded in block `11626065`. Its address contains 8,648 bytes of runtime code, and ABI-compatible `marketCount()` and `allMarkets()` calls returned the two expected markets after creation. Explorer source-code verification has not been submitted.

The happy path covered independent creation and arbitration, two opposing purchases with quote/slippage protection, rejection of early and unauthorized resolution, rejection of trading at the close boundary, arbitrator resolution, winner and creator pull claims, and rejection of repeated claims. The factory reports both markets through `marketCount()` and `allMarkets()`, and the resolved market records two `SharesBought` events, 0.0007 ETH total collateral, 0.0002 ETH volume, and two bets.

Public happy-path transactions:

- [Create market](https://sepolia.etherscan.io/tx/0xc7947add458c43a0c7b5f28d2549b1693b640ab8b43e83a56c21297ecfbbd5f6)
- [Buy Yes](https://sepolia.etherscan.io/tx/0x3916b74bc0e4b5c2f6fded7a03719e18e87d020835cdd0566a8a314cb43f69f0) and [buy No](https://sepolia.etherscan.io/tx/0x54224f01d04c4b1c0c4b236fb0541c0218bdedc237a99bcb2d143206d828070e)
- [Resolve Yes](https://sepolia.etherscan.io/tx/0xd0db1f1cfe4d4bfe3a07a0eb865ed48264a1a85c5686328b199a0cd713944f18)
- [Winner claim](https://sepolia.etherscan.io/tx/0x189b6e711b20a1bbf380612140fd0d5552fd9e1b8c697d886a026565737ec537) and [creator remainder claim](https://sepolia.etherscan.io/tx/0x72cdbae2c5463142e51cf6e713b78d2466e2f622023dcf83e6866e9c32a37537)

The [cancellation-path market creation](https://sepolia.etherscan.io/tx/0x78c778976438cbaf334cacc8074b49da9749400fb2c5ec29e41b48c526820ca2) was deliberately left unresolved after [Yes](https://sepolia.etherscan.io/tx/0x7dd8fdeb6c69296cb7a5aad4f7f7cbb7f75c5b9bb1d76b2f00d76e48fc73f7e2) and [No](https://sepolia.etherscan.io/tx/0xe176bdb87d53b106bb8c86477cf50300f75c44f45d7d97c5284d5091d3336a29) purchases. Early cancellation was rejected, and its immutable seven-day grace period ends at **September 10, 2026 10:49:24 UTC**. Cancellation, participant refunds, creator remainder withdrawal, and repeat-claim rejection remain pending until that timestamp; the grace period was not shortened for testing.

### Sepolia V1.2 deployment — one-hour grace period

V1.2 source commit `90529479ffffa75f694f301e253ab0a720323a3d` reduces the cancellation grace period for newly deployed markets from seven days to one hour so the complete public cancellation workflow can be tested in a single session. This required a new factory deployment: V1.1 and its markets are immutable and retain their seven-day grace period. The pending V1.1 market remains an active liability and must still be cancelled and settled through its original contract after its existing deadline, even though the accelerated V1.2 market completes the V1-family cancellation milestone.

- Factory: [`0xaCBbddeB46D9D973Ea0Ac15fd55BE862023CB144`](https://sepolia.etherscan.io/address/0xaCBbddeB46D9D973Ea0Ac15fd55BE862023CB144)
- Deployment transaction: [`0x9e7e26d3d451e0e02a209664d41b10142f33e34a2cd430a6ef7a48ab2f4573b6`](https://sepolia.etherscan.io/tx/0x9e7e26d3d451e0e02a209664d41b10142f33e34a2cd430a6ef7a48ab2f4573b6)
- Accelerated cancellation-path market: [`0x47e0393D0BcF7ef30C002f830C55a54eef992f87`](https://sepolia.etherscan.io/address/0x47e0393D0BcF7ef30C002f830C55a54eef992f87)

The replacement factory was deployed in block `11630976` on September 4, 2026 at 03:49:24 UTC. Its address contains 8,646 bytes of runtime code, and `marketCount()` and `allMarkets()` return the accelerated market. The market reports a 3,600-second grace period. Trading closed at September 4, 2026 03:57:24 UTC, resolution began at 03:59:24 UTC, and cancellation became eligible at 04:59:24 UTC. Read-only simulations confirmed that an early cancellation reverted with `TooEarly` and a post-close purchase reverted with `TradingClosed`.

The creator supplied 0.0001 ETH of liquidity, and two participants made opposing 0.00005 ETH purchases. The resulting market recorded 0.0002 ETH total collateral, 0.0001 ETH volume, and two bets. It was deliberately left unresolved. Participant one permissionlessly [cancelled it](https://sepolia.etherscan.io/tx/0xdf32b6d0ffc46b3d0e9eba31feab1affa077150dc969bcdf30f1d97a67a51249) at September 4, 2026 04:59:48 UTC, after which [participant one](https://sepolia.etherscan.io/tx/0xe6a1c7fa3b5db6f87c1d406df6b82709fe734e1e31bb0c25067c1f290798ffc5) and [participant two](https://sepolia.etherscan.io/tx/0x290ade67089ee4790a9f941482882c39f2e8b2a41ab50d652c1d28fa58bfebfe) each pulled their exact 0.00005 ETH refund, and the [creator pulled the 0.0001 ETH remainder](https://sepolia.etherscan.io/tx/0x530660665823e65dbe13502123c894f7e51791dd660fcd5bc8fbffde4c4a78c5). The final status is `Cancelled`, both participant contributions are zero, `creatorClaimed` is true, and the contract balance is zero. Read-only repeat participant and creator claim simulations reverted with `NothingToClaim`.

Public setup transactions:

- [Create accelerated market](https://sepolia.etherscan.io/tx/0x47c913b28c9fdbf4dc605b12fd0c524c1cdc560c9e648fe8b320d0beafdfc7cd)
- [Buy Yes](https://sepolia.etherscan.io/tx/0x9994a9d43215d7e29a21f3c2d098cc6dfe4c87e59fd1b2de38545df143845e85) and [buy No](https://sepolia.etherscan.io/tx/0xfbbddfc4c6cfd61d7a40e5e16a4125c3afa0a75233204079390f9d39c1978f12)

The run used 0.004100115744351425 Sepolia ETH in gas and sent 0.0002 Sepolia ETH in gross collateral, for a conservative gross spend of **0.004300115744351425 Sepolia ETH**, below the authorized 0.02 Sepolia ETH cap. Refunds were not netted against this total. Explorer source-code verification has not been submitted.

The deployment and initial lifecycle charged approximately 0.007519 Sepolia ETH in gas plus sent collateral, below the authorized 0.025 ETH cap. A complete public-testnet lifecycle still requires externally supplied deployment credentials, test ETH, and independent creator/arbitrator/participant wallets. Local tests do not substitute for the public-network smoke test.

## V2 roadmap: fully on-chain order book

V2 satisfies the position-exit requirement with a fully on-chain peer-to-peer order book, not AMM sell-back. A seller escrows existing outcome shares in a fixed-price order stored by ID in the market contract. A buyer fills a specified order directly, with support for partial fills, seller cancellation, expiry no later than the trading deadline, and protection against stale or changed orders. The contract does not iterate over orders or bettors to find matches.

Order creation, fills, cancellations, and escrow recovery emit sufficient events for the frontend to reconstruct the active book from bounded Sepolia log scans and then confirm current contract state. No database is required for correctness. A future indexer may cache public order data for faster discovery, but contract storage remains authoritative and all fills, cancellations, ownership changes, and settlement rights are enforced on-chain.

Buyer payments accrue as fee-free, seller-specific pull payments rather than being pushed during a fill. A proportional per-outcome cancellation cost basis moves with every fill so a cancellation refund follows the current holder. Secondary trades transfer only shares that were already issued, cannot create additional redemption liability, and stop exactly at `closeTime`. Unfilled escrowed shares remain recoverable after trading closes. V2 uses separately versioned contracts, factory configuration, and ABIs so existing V1.1 and V1.2 markets and liabilities remain unchanged and accessible.

### Sepolia V2 deployment and live test

V2 source commit `194553c4bc13d6ecaa2b2199ad6044e43957b211` was deployed and exercised on Sepolia on September 4, 2026. The independently versioned factory is [`0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E`](https://sepolia.etherscan.io/address/0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E), deployed in [transaction `0x2901…217e`](https://sepolia.etherscan.io/tx/0x2901a5b0ea99dba1fdbe47e7af57cbeac129351bf85fd9f8e8f9b73bc43f217e) at block `11633712`. Its 12,407-byte runtime code is present, `marketCount()` returns two, and `allMarkets()` returns both live-test markets. Explorer source-code verification has not been submitted.

- The [resolution market](https://sepolia.etherscan.io/address/0x1dDf74C4b09cF546d5c630D9fEB53fB920cC46Cd) was created in [transaction `0xf453…81b`](https://sepolia.etherscan.io/tx/0xf45342e2e3bc63f492fdad884acfd612c46ee6172a6b49a73820ca5274ebc81b). Its test covered opposing primary purchases, partial and complete order fills, seller cancellation, post-close escrow recovery, seller-proceeds withdrawal, a simulated post-close purchase rejection, arbitrator resolution, winner claims by both current holders, and the creator remainder. It finished resolved with zero balance and zero pending proceeds.
- The [cancellation market](https://sepolia.etherscan.io/address/0x8058c561Fc7CDD149c487E216529fa7FF487e5e6) was created in [transaction `0xe687…f5d`](https://sepolia.etherscan.io/tx/0xe6877eb36e412dd573ea87937872d5220b160d674b1abf7c59d942b165e62f5d). It covered opposing purchases, a full secondary fill, seller-proceeds withdrawal, permissionless cancellation after the 3,600-second grace period in [transaction `0xf888…6ca7`](https://sepolia.etherscan.io/tx/0xf888b58ee9d8770f4479935b19da57db1b05e73dde0237495bdaeb2d1d1e6ca7), current-holder refunds, and the creator remainder. It finished cancelled with zero balance and zero pending proceeds.

The complete authorized run consumed `0.010004627044935792` Sepolia ETH in gas and sent `0.000249545454545455` Sepolia ETH in gross collateral and order payments. The conservative gross spend was **`0.010254172499481247` Sepolia ETH**, without netting returned claims or proceeds, below the authorized `0.030` Sepolia ETH cap. Configure `NEXT_PUBLIC_V2_FACTORY_ADDRESS=0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E` to enable this deployment while retaining every configured V1.1 and V1.2 factory.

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

### Sepolia V3 deployment and live test

V3 source commit `34f51b699d836797b07a12e51ff06cab5a262f47` was deployed and exercised on Sepolia on September 5, 2026. The independently versioned unified factory is [`0xB60cEb9a8393E3E8e5876f58bEc4f2Fa3E893b64`](https://sepolia.etherscan.io/address/0xB60cEb9a8393E3E8e5876f58bEc4f2Fa3E893b64), and the fixed-supply demonstration token is [`0x90A780DC9047F336b27F975D9dB59Fcbdd91600f`](https://sepolia.etherscan.io/address/0x90A780DC9047F336b27F975D9dB59Fcbdd91600f). Deployment completed in block `11642029` at `2026-09-05T18:19:24Z`. Runtime reads found 18,408 bytes at the factory and 1,235 bytes at the token. The deployer is the factory owner, the pending owner is zero, kSGD is enabled with six decimals, and the token reports the expected name, symbol, `1,000,000 kSGD` fixed supply, and deployer allocation. Explorer source-code verification has not been submitted.

- The [native resolution market](https://sepolia.etherscan.io/address/0x99024197e25ADa33e4795AbE05Af2b4Ddc3837d9) covered opposing primary purchases, partial and complete secondary fills, seller order cancellation, pull-based proceeds, post-close order recovery, read-only deadline and authorization failures, arbitrator resolution, claims by both current winning holders, and creator settlement. It finished Resolved with outcome zero winning, zero ETH balance, zero pending proceeds, one cancelled order, one recovered order, and two secondary fills.
- The [kSGD cancellation market](https://sepolia.etherscan.io/address/0x2172395BCfd4BA8118Cd4a2b5A46876E345c93Ac) covered factory and market allowances, opposing token purchases, partial and complete token-denominated secondary fills, pull-based seller proceeds, order cancellation and recovery, exact-balance solvency checks, early-cancellation rejection, permissionless cancellation after the 3,600-second grace period, current-holder refunds, and creator settlement. Immediately before cancellation it held exactly `120 kSGD`, matching `20 kSGD` of current-holder cancellation basis plus `100 kSGD` of creator liquidity. It finished Cancelled with zero kSGD balance, zero pending proceeds, and repeat claims rejected.
- Both markets report `VERSION() == 3`. The factory reports two markets in creation order and retains kSGD as its single supported token. Each market recorded two primary bets, two secondary fills, one seller cancellation, and one post-close recovery. Read-only simulations also confirmed invalid outcome, price, expiry, collateral-mode, allowance, self-fill, premature recovery/resolution/cancellation, post-close buy/fill/create/cancel, and repeat-settlement failures.
- The complete run submitted 39 successful transactions using 13,208,196 gas. Actual gas cost was `0.015022133414510759` Sepolia ETH. Gross native liquidity, purchases, and order payments were `0.000220833333333334` ETH, so conservative gross spend without netting claims was **`0.015242966747844093` Sepolia ETH**, below the explicitly authorized `0.075` ETH cap. Gross token collateral and order payments were `124.772728 kSGD`; the three initial wallet distributions moved an additional `3,000 kSGD` of economically worthless test tokens.

Configure `NEXT_PUBLIC_V3_FACTORY_ADDRESS=0xB60cEb9a8393E3E8e5876f58bEc4f2Fa3E893b64` while retaining the V1-family and V2 factory settings. The locally hosted frontend discovered all versions, displayed both V3 collateral modes, reconstructed their event history, and rendered six-decimal kSGD amounts. The live check also exposed and fixed a client-side BigInt query-key serialization error on market detail pages.

![Kronosight frontend discovering the settled V3 markets alongside all earlier versions](docs/v3-sepolia-live.png)

![Settled V3 kSGD cancellation market with token-formatted history](docs/v3-sepolia-token-market.png)

<details>
<summary>Complete V3 public transaction manifest (39 successful transactions)</summary>

- Deployment: [`0xb71b…0adb`](https://sepolia.etherscan.io/tx/0xb71b90103a0a5b4acd964b8ba2888e73dc02b0822b58044db9d52976df3a0adb), [`0x4718…f49b`](https://sepolia.etherscan.io/tx/0x4718bab74cea534d33180de5648a2a8f63571a9e9e65e0a1102c3681ff92f49b), [`0xf15b…873d`](https://sepolia.etherscan.io/tx/0xf15b4152f04dda30171e1c28810b0de7be13007b0bb1d4cd3b55ce257ea0873d).
- kSGD distribution and market creation: [`0xe848…b557`](https://sepolia.etherscan.io/tx/0xe84814838b54a4000b3ad8d5ca87106d6d1a5024db93305c8b31e4701d26b557), [`0x504a…22da`](https://sepolia.etherscan.io/tx/0x504a8b4dafe35c78b27414b55c76ba02d3747c60209ec8b20b34f795890822da), [`0x4024…c155`](https://sepolia.etherscan.io/tx/0x40241a9712112a254733015685bbe2af92ec3283dab946586818696db55cc155), [`0xdfc0…125f`](https://sepolia.etherscan.io/tx/0xdfc05402bf7ffbff74074f21981f2bba2562127363fe54ac4a0fa7922042125f), [`0x5e32…3b9b`](https://sepolia.etherscan.io/tx/0x5e3264aa6e86008524b20bb93717c305685874b441a2a313399f3281de9c3b9b), [`0xb613…7432`](https://sepolia.etherscan.io/tx/0xb613ef2a60c6d51bed82210704060d47d653489cc052300e255553c7e3917432).
- Native trading: [`0x8784…8314`](https://sepolia.etherscan.io/tx/0x8784473d8c336dfa167e67c1264a77c0abe88722571f14fba9cb2fa81de78314), [`0x59ea…0571`](https://sepolia.etherscan.io/tx/0x59eaec097189b9d64d124d813cd345bd3e1dfca0ae97599dbbf19e6b86fb0571), [`0x051f…b217`](https://sepolia.etherscan.io/tx/0x051f502fced958b870bfd621d61f861087f9a9c9f200f6963c2092e2b6d7b217), [`0xc639…4540`](https://sepolia.etherscan.io/tx/0xc63906146396cc59ef9328761ccbf4f225590e435a3efe025bd0bae432d54540), [`0x3251…8ee0`](https://sepolia.etherscan.io/tx/0x3251a5916aada33305eea756bfa2a00a754b906b193596c667e9b6ffd4de8ee0), [`0x2c76…8911`](https://sepolia.etherscan.io/tx/0x2c7664c1a9521ae5635951e4d17dd96dd38872ca483749d346db5fc4a66d8911), [`0xa1fe…1a49`](https://sepolia.etherscan.io/tx/0xa1fe2d25e53d3403b680cc1725c93e3993884728ba77d2e8acb5eab7cdf81a49), [`0xd44e…cabd`](https://sepolia.etherscan.io/tx/0xd44ef97d173afcec4b5890eecf02a86363da3a8d734552007ad6d41b66d9cabd), [`0x19e8…0905`](https://sepolia.etherscan.io/tx/0x19e87216006af9a63c018849a7aa25de18866536854784180354be9021ff0905).
- Token trading: [`0xaac7…fe1b`](https://sepolia.etherscan.io/tx/0xaac71310037348d71d2870213d59aba65dd8692011fe0634be29ef9abc8cfe1b), [`0x3145…699a`](https://sepolia.etherscan.io/tx/0x31459795db50601b39d3930c47d2c0e569d9bed79518324c9979c64e2811699a), [`0x58f2…ccce`](https://sepolia.etherscan.io/tx/0x58f2b7637a0bbde8284a98ceb11bd6a33cb7b6129edaaf50c39845d52ddbccce), [`0x766a…6b25`](https://sepolia.etherscan.io/tx/0x766a16e0ef152544f28981a1b65512e15e525f70e3d6ce0027c437ca78bd6b25), [`0x74b1…255e`](https://sepolia.etherscan.io/tx/0x74b18ef3be966bc2abdea26dbcc18adcd4522a82a02c30b80491cd03d75f255e), [`0x1b09…179e`](https://sepolia.etherscan.io/tx/0x1b09dcf750a8c762373353f3a3a4e15852a0a49a64510a258394cfb80d20179e), [`0xe675…ea18`](https://sepolia.etherscan.io/tx/0xe67595c2ab0d1186820d2185adf7bebfc0282ad692e770ef77a048f32cc1ea18), [`0xbd94…6d9e`](https://sepolia.etherscan.io/tx/0xbd946e6cf7830ae8e5f152944ff022ea6c17b55aea34f123627035a83e616d9e), [`0xafdc…57c6`](https://sepolia.etherscan.io/tx/0xafdc098bfa6412bb24d839465a42c59084034dc274cc9bf36578a20ac32357c6), [`0x6d0a…1933`](https://sepolia.etherscan.io/tx/0x6d0a5dd2ee81ba6c92b5138752767613a5075cec1ad24f00262eac28b9251933), [`0x9d2c…64f3`](https://sepolia.etherscan.io/tx/0x9d2c3e16531edf6c658ce3f01e44614c424cbdf71f9e904a9a6ccdbf345e64f3).
- Post-close recovery: [`0xab6f…8f05`](https://sepolia.etherscan.io/tx/0xab6f28c07b55368b7cde03e8c6774d772da3ef3e94a980a6abda2913bb2c8f05), [`0xf88c…885b`](https://sepolia.etherscan.io/tx/0xf88c194527489947e2d062ee20a9e40b68af2731e35b7139d3d41c0fd34c885b).
- Native resolution and settlement: [`0x683a…bcd9`](https://sepolia.etherscan.io/tx/0x683a289a03fc053e2b1edd563101a806c39c64eedebe4f7dd0f022a37f3fbcd9), [`0xd17e…ec67`](https://sepolia.etherscan.io/tx/0xd17e58229a2e702c79efe86504291961bac942fba35dc36e74c9dd3663b2ec67), [`0x52c0…50c0`](https://sepolia.etherscan.io/tx/0x52c06baa96977c13dfb7319f51294fb848de0297cc7812ac0c781e00225750c0), [`0x5a45…402a`](https://sepolia.etherscan.io/tx/0x5a45173d2d18954ba10c2421fd29397436d27a69086c67d0b889364e030c402a).
- Token cancellation and settlement: [`0xc332…314d`](https://sepolia.etherscan.io/tx/0xc332ebe600331e415e73769ce5db19221a80148dd6bb4efdefb96ec25cf2314d), [`0xa944…1b0d`](https://sepolia.etherscan.io/tx/0xa9442cfda0d6ebae65fc9d8aa6fcf4e9f8b5452f95e366ed18d797a8837c1b0d), [`0x8b98…967b`](https://sepolia.etherscan.io/tx/0x8b98c30220342885f37f5b7a0cdddb33402042d048472e1dbf3ac4b11585967b), [`0xb208…d5d8`](https://sepolia.etherscan.io/tx/0xb208c29ebfd56818e53c3c49809f6b472e55433c4a11e00958c514650f8dd5d8).

</details>

### Sepolia V4 deployment and live test

V4 source commit `50295fce04fd5edc01227057002d36eb36bd76cc` was deployed and exercised on Sepolia on September 7, 2026. The independently versioned contracts are the [`PredictionMarketFactoryV4` factory](https://sepolia.etherscan.io/address/0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2), [`TopicReputationRegistryV4` registry](https://sepolia.etherscan.io/address/0x9999aCa3215a4E3a3E196c875f557FF389e325Fa), and fixed-supply [`KronosightTestSGD` token](https://sepolia.etherscan.io/address/0x5238813439963FdafeF1A5eb18C722CD8De72140). Deployment completed in block `11651888` at `2026-09-07T04:36:12Z`. Runtime reads found 22,636 bytes at the factory, 3,239 bytes at the registry, and 1,235 bytes at the token. The deployer owns the factory and registry, the registry points to the V4 factory, kSGD is enabled with six decimals, and Politics, Sports, Economics, and Technology are enabled. Explorer source-code verification has not been submitted.

- The [Technology native-resolution market](https://sepolia.etherscan.io/address/0x1A48970776b453d34b2D2A9288B66DcE93cd6939) covered opposing primary purchases, a secondary share transfer, pull-based seller proceeds, arbitrator resolution, permissionless reputation finalization for both participants, claims by both current winning holders, and creator settlement. It finished Resolved with outcome zero winning, `VERSION() == 4`, zero ETH balance, and zero pending proceeds.
- The [Economics kSGD-resolution market](https://sepolia.etherscan.io/address/0xc80C54985499373F63f93Fb174D560Cb6aD5638D) covered token distribution, factory and market allowances, opposing token purchases, arbitrator resolution, permissionless reputation finalization for both participants, the winning participant claim, and creator settlement. It finished Resolved with outcome one winning, `VERSION() == 4`, zero kSGD balance, and zero pending proceeds.
- Both reputation-weighted forecasts normalized to exactly `1e18` and froze at 50%/50%. The native winning forecaster recorded a `1e18` Technology score with `0.000040625e18` evidence; the token winning forecaster recorded a `1e18` Economics score with `10e18` evidence. Each registry record reports one observation.
- The run submitted 35 successful transactions. One additional token sell-order creation reverted because its expiry became invalid as the short live-test trading window closed; it created no order and changed no market state. The native order-book path succeeded, while token secondary transfers remain covered by the local V4 lifecycle suite rather than claimed as a successful public-network check.
- Including that reverted attempt, actual gas cost was `0.017426592133637421` Sepolia ETH. Gross native liquidity, primary purchases, and the native order payment were `0.0002078125` ETH, making conservative gross spend **`0.017634404633637421` Sepolia ETH**, below the explicitly authorized `0.075` ETH cap. Gross token liquidity and purchases were `120 kSGD`; the three initial wallet distributions moved an additional `3,000 kSGD` of economically worthless test tokens.

Configure `NEXT_PUBLIC_V4_FACTORY_ADDRESS=0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2` while retaining every configured V1–V3 factory.

<details>
<summary>Complete V4 public transaction manifest (35 successful, one reverted)</summary>

- Deployment and configuration: [`0xe969…f222`](https://sepolia.etherscan.io/tx/0xe969f5a74ad4f414649e35280ee6158453a7f90f33272949894e57c5a4b4f222), [`0xacba…09c9`](https://sepolia.etherscan.io/tx/0xacbabf9fdf5090468cec0bcaeca50388167e6505fb8ed696d345ebe2ad9a09c9), [`0xb282…c55e`](https://sepolia.etherscan.io/tx/0xb2823d75559629dcac472d6e0eceb424aa6737aaa173c0a06bb7b34d51e9c55e), [`0x15b2…2300`](https://sepolia.etherscan.io/tx/0x15b240ef403d628b8b78f842e51852f84c2cb8895147ffdaf559b4c3f6d92300), [`0x0496…f5e7`](https://sepolia.etherscan.io/tx/0x0496281b3e329f5562e2496f0c6a42747274608d66fd335711ceb88281e7f5e7), [`0x109f…d9ca`](https://sepolia.etherscan.io/tx/0x109ff87270d17761caf6b8018bb25d87b98ab637a4accb407c474c868498d9ca), [`0xadc7…c354`](https://sepolia.etherscan.io/tx/0xadc7225767b461fb450ccb56909c46be16933a3113924d378f013407100ac354), [`0x74b9…a690`](https://sepolia.etherscan.io/tx/0x74b9ff4e39b5f9f42ba4c368018d2894225bda23202ff5d41290d8b37620a690), [`0xa77f…519b`](https://sepolia.etherscan.io/tx/0xa77fd3571ac7032e018d38d978549de2b595d243429eb2511eee0b7f3d30519b).
- Token distribution, allowances, and market creation: [`0x9231…566f`](https://sepolia.etherscan.io/tx/0x923130c8082e5e39ae11b248d06129b9f83e7ff91a4308ccdc6b131fd95c566f), [`0x0560…2f96`](https://sepolia.etherscan.io/tx/0x05602405e8be5d177f000654aabd2b0ec2938db67c695c7e61e614ce002e2f96), [`0x261a…35dd`](https://sepolia.etherscan.io/tx/0x261aec2593a2f40f55c94e71750345ef14c84dc5f2b43b99092326aca52a35dd), [`0x4ae7…1cec`](https://sepolia.etherscan.io/tx/0x4ae7ee6d5d1ccb0c71bf8698dbf35cffc8f5c90a33ab0672680d3dcdbfca1cec), [`0x116f…d1fd`](https://sepolia.etherscan.io/tx/0x116fe164ccf4d6137fa823dc71fc6f6c2e7041ad839c59369d4d9655b9f8d1fd), [`0x768a…74ea`](https://sepolia.etherscan.io/tx/0x768ad8e45c7f4f4a2b975f1cb8a483ba42baa9333078a08c27371d4cf4bd74ea), [`0x8806…af96`](https://sepolia.etherscan.io/tx/0x88060e35fef89fb1162cfc7989bd30e6c5f315ddc1db92737ca943774534af96), [`0xed71…0ea1`](https://sepolia.etherscan.io/tx/0xed71ae4bdefc1b0e38a9c6e2e56bce3bea401d44417d1d6efffc6c4fa54b0ea1).
- Primary and secondary trading: [`0xe0e5…6b2f`](https://sepolia.etherscan.io/tx/0xe0e57346221135907f8376f98196ddba8abd5d2bc59ddc3ebf27f79b24a26b2f), [`0xe43b…1a9`](https://sepolia.etherscan.io/tx/0xe43b09b930c3b82f9418767cabd158540d8a8997b1fcc160832e24dcb35061a9), [`0xc9bf…b6b7`](https://sepolia.etherscan.io/tx/0xc9bf57277cad1dc7f6532a4231ff5c4202b88dc105ff917de89592a70ca2b6b7), [`0x62c2…1f17`](https://sepolia.etherscan.io/tx/0x62c24a5bec4073db81800cf4581e85aebd369eb2d10062438fc3b86cc4031f17), [`0x222a…58ab`](https://sepolia.etherscan.io/tx/0x222aa586dea77cb6a40604b4fd59a9f063383c13c584cd3bda5e94b9147058ab), [`0x10bf…db7`](https://sepolia.etherscan.io/tx/0x10bf0a1ba105f7992990e61881e43013dff0ba53c235af02642cfff674f54db7), [`0xc04e…1806`](https://sepolia.etherscan.io/tx/0xc04ebf70da76ab41bbb8df96a1f3ab80f21e9a8497190a74a4d373fb06a71806). The expired token-order attempt [`0xf621…3100`](https://sepolia.etherscan.io/tx/0xf6217fddbf62e00ccbd64a16a9c928adf592d713139b6366a7509d7a166c3100) reverted.
- Resolution and reputation finalization: [`0x9d6a…72dd`](https://sepolia.etherscan.io/tx/0x9d6ad1698bca8f4a956605cae79bde76c2bd9ed1f4460279fe4990c5b32f72dd), [`0xf895…1c77`](https://sepolia.etherscan.io/tx/0xf8955b7530002ece16d33f92c7188eb5f88c320f44e1362babd7031d35c81c77), [`0x6d1d…84b8`](https://sepolia.etherscan.io/tx/0x6d1d465d4f04bcc071b96ed1e14d32318c495778ed64c3a2aa801dd78ab084b8), [`0x4574…c47b`](https://sepolia.etherscan.io/tx/0x4574c23a99704f375bc616282880adb71c97efc443f7ac39591aca7173cfc47b), [`0xb817…2878`](https://sepolia.etherscan.io/tx/0xb81709177847d540451d4b48cc80c0d3c3fdc2d2e276e142779333b6c83e2878), [`0x2060…7143`](https://sepolia.etherscan.io/tx/0x2060f99464d7288b250e24d982d76d33851943a56c6280ebf5a9620655697143).
- Participant and creator settlement: [`0xeef3…43f4`](https://sepolia.etherscan.io/tx/0xeef3c65598243a9e67d09ba9e0ec1d680ba4d35be0be44c1336f3bcd4dfa43f4), [`0x58a9…efa0`](https://sepolia.etherscan.io/tx/0x58a9526d4bdc29b7c4d06f30c6c6b8fd77742283cd2c05867325d7f4b568efa0), [`0x7f38…ea8f`](https://sepolia.etherscan.io/tx/0x7f3839a276f1d59e9b97c7b96b8fa4d5284812dd4081c1b9d11d732fce2bea8f), [`0x7443…9f0b`](https://sepolia.etherscan.io/tx/0x74439c6ab5ea4a08506e470ec91fdcf066720c2c8bbefc03a193156ac2a39f0b), [`0x88b4…e226`](https://sepolia.etherscan.io/tx/0x88b4cb247936e9f82e92ecc723a065eea214d496f736f4df5fa034406d24e226).

</details>

## Known limitations

Kronosight is an unaudited student-project MVP for Sepolia only. Deployed V1.1 and V1.2 markets have no selling or transferable shares; the separately versioned V2 adds only sell-side order-book transfers. V3 adds native-ETH and allowlisted ERC-20 collateral and is deployed separately on Sepolia. The project has no protocol fees or decentralized dispute process. V4 topic reputation is an unaudited forecasting signal and never changes financial payouts. The fixed-product, token-transfer, and order-book arithmetic and long-running economic behavior require independent review before any use beyond a testnet demonstration.

The local contract suite exercises full-precision quote arithmetic, pull-payment claim ordering, rejected ETH transfers, and malicious re-entrant claim attempts. These tests improve demonstration confidence but do not constitute an audit.

Never use a wallet holding real funds for development. Sepolia ETH and kSGD have no monetary value. V1.1 and V1.2 exclude selling shares, and V2 should be enabled only with its separately configured factory address. Deployed V1.1, V1.2, and V2 markets use ETH collateral; the separately deployed V3 adds allowlisted ERC-20 collateral. V1–V3 exclude reputation weighting; V4 adds a separate topic-weighted forecast signal. All versions exclude protocol fees and decentralized disputes.
