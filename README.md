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
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://your-credential-free-sepolia-rpc.example
SEPOLIA_RPC_URL=https://your-sepolia-rpc.example
PRIVATE_KEY=your_dedicated_sepolia_deployer_key
```

Use a dedicated Sepolia-only wallet. Never use or commit a wallet that controls real assets. `SEPOLIA_RPC_URL` and `PRIVATE_KEY` are consumed only by deployment tooling; browser-accessible configuration must use the `NEXT_PUBLIC_` variables. `NEXT_PUBLIC_SEPOLIA_RPC_URL` is optional and must only contain a credential-free public endpoint because Next.js embeds it in browser code.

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

### Sepolia V2 deployment and live test

V2 source commit `194553c4bc13d6ecaa2b2199ad6044e43957b211` was deployed and exercised on Sepolia on September 4, 2026. The independently versioned factory is [`0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E`](https://sepolia.etherscan.io/address/0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E), deployed in [transaction `0x2901…217e`](https://sepolia.etherscan.io/tx/0x2901a5b0ea99dba1fdbe47e7af57cbeac129351bf85fd9f8e8f9b73bc43f217e) at block `11633712`. Its 12,407-byte runtime code is present, `marketCount()` returns two, and `allMarkets()` returns both live-test markets. Explorer source-code verification has not been submitted.

- The [resolution market](https://sepolia.etherscan.io/address/0x1dDf74C4b09cF546d5c630D9fEB53fB920cC46Cd) was created in [transaction `0xf453…81b`](https://sepolia.etherscan.io/tx/0xf45342e2e3bc63f492fdad884acfd612c46ee6172a6b49a73820ca5274ebc81b). Its test covered opposing primary purchases, partial and complete order fills, seller cancellation, post-close escrow recovery, seller-proceeds withdrawal, a simulated post-close purchase rejection, arbitrator resolution, winner claims by both current holders, and the creator remainder. It finished resolved with zero balance and zero pending proceeds.
- The [cancellation market](https://sepolia.etherscan.io/address/0x8058c561Fc7CDD149c487E216529fa7FF487e5e6) was created in [transaction `0xe687…f5d`](https://sepolia.etherscan.io/tx/0xe6877eb36e412dd573ea87937872d5220b160d674b1abf7c59d942b165e62f5d). It covered opposing purchases, a full secondary fill, seller-proceeds withdrawal, permissionless cancellation after the 3,600-second grace period in [transaction `0xf888…6ca7`](https://sepolia.etherscan.io/tx/0xf888b58ee9d8770f4479935b19da57db1b05e73dde0237495bdaeb2d1d1e6ca7), current-holder refunds, and the creator remainder. It finished cancelled with zero balance and zero pending proceeds.

The complete authorized run consumed `0.010004627044935792` Sepolia ETH in gas and sent `0.000249545454545455` Sepolia ETH in gross collateral and order payments. The conservative gross spend was **`0.010254172499481247` Sepolia ETH**, without netting returned claims or proceeds, below the authorized `0.030` Sepolia ETH cap. Configure `NEXT_PUBLIC_V2_FACTORY_ADDRESS=0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E` to enable this deployment while retaining every configured V1.1 and V1.2 factory.

## Known limitations

Kronosight is an unaudited student-project MVP for Sepolia only. Deployed V1.1 and V1.2 markets have no selling or transferable shares; the separately versioned V2 adds only sell-side order-book transfers. V3 implements native-ETH and allowlisted ERC-20 collateral locally but is not deployed yet. The project has no protocol fees, reputation system, or decentralized dispute process. The fixed-product, token-transfer, and order-book arithmetic and long-running economic behavior require independent review before any use beyond a testnet demonstration.

The local contract suite exercises full-precision quote arithmetic, pull-payment claim ordering, rejected ETH transfers, and malicious re-entrant claim attempts. These tests improve demonstration confidence but do not constitute an audit.

Never use a wallet holding real funds for development. Sepolia ETH and kSGD have no monetary value. V1.1 and V1.2 exclude selling shares, and V2 should be enabled only with its separately configured factory address. Deployed V1.1, V1.2, and V2 markets use ETH collateral; the locally implemented, not-yet-deployed V3 adds allowlisted ERC-20 collateral. All current versions exclude reputation weighting, protocol fees, and decentralized disputes.
