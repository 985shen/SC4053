# CrowdCast Prediction Market

CrowdCast is a Sepolia-first Ethereum prediction market demonstration. Anyone can create a multi-outcome market, provide initial liquidity, buy outcome shares, inspect implied probabilities, and nominate a wallet that resolves the result. Winning shares redeem for test ETH.

See [PREREQUISITES.md](PREREQUISITES.md) for the complete software, wallet, Sepolia, environment, and dependency checklist.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure `.env.local` without committing it:

```dotenv
NEXT_PUBLIC_FACTORY_ADDRESS=0xDeployedFactoryAddress
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://your-credential-free-sepolia-rpc.example
SEPOLIA_RPC_URL=https://your-sepolia-rpc.example
PRIVATE_KEY=your_dedicated_sepolia_deployer_key
```

Use a dedicated Sepolia-only wallet. Never use or commit a wallet that controls real assets. `SEPOLIA_RPC_URL` and `PRIVATE_KEY` are consumed only by deployment tooling; browser-accessible configuration must use the `NEXT_PUBLIC_` variables. `NEXT_PUBLIC_SEPOLIA_RPC_URL` is optional and must only contain a credential-free public endpoint because Next.js embeds it in browser code.

### Cursor Cloud Agent

The repository-managed `.cursor/environment.json` prepares Cursor Cloud Agent environments automatically. Its install step runs `npm ci` and `npm run contracts:compile`, and its `dev` terminal starts `npm run dev` with the Next.js application exposed on port 3000. The first environment build requires internet access to download npm packages and the pinned Solidity compiler.

Cloud Agents start in the safe demo-catalog mode unless `NEXT_PUBLIC_FACTORY_ADDRESS` is supplied through the environment. Live Sepolia discovery and contract deployment still require the externally configured variables described above. Add secrets through the Cloud Agent environment settings; never place a private key, seed phrase, or credentialed RPC URL in `.cursor/environment.json` or any committed file.

Browser-injected wallets are always available. Set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` to a project ID from WalletConnect Cloud to additionally enable the WalletConnect QR-code option; when it is empty, the application omits WalletConnect without disabling injected wallets.
The frontend uses viem's default Sepolia transport when `NEXT_PUBLIC_SEPOLIA_RPC_URL` is empty. Set it to a credential-free public Sepolia endpoint if that default is unavailable in the local environment; never expose an authenticated RPC URL through a `NEXT_PUBLIC_` variable.
On narrow screens, the navigation condenses its brand and keeps both wallet choices in a single compact row; connection errors expand the navigation instead of overlapping page content.

Set `NEXT_PUBLIC_FACTORY_ADDRESS` after deploying `PredictionMarketFactory`. Until it is configured, the interface keeps live actions disabled and clearly labels its sample catalog as demo data. Once configured, it discovers markets from the factory and supports on-chain creation, quoting, purchases, arbitration, cancellation, and claims.

The configured factory address is validated before any RPC request. Contract-read failures show retryable error states instead of indefinite loading placeholders, and unknown demo-market IDs show a dedicated not-found page. All contract writes are pinned to Sepolia and remain disabled while the connected wallet is on another network.

Live market cards participate in the Open/Closed filters and show lifecycle status, outcome probabilities, trading and resolution dates, collateral, and total bet count. Cards move between the filters at the exact trading deadline. Market details also display cumulative trading volume, the connected wallet's non-transferable shares for every outcome, and a market-wide purchase history reconstructed from public `SharesBought` events using provider-friendly bounded block ranges, with links to the Sepolia transactions. Participant settlement remains pull-based; displaying events does not require storing or iterating over a bettor list in the contract.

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
```

Only source an `.env.local` file that you created and control because sourcing executes shell syntax. `set -a` exports the file's assignments without printing them so Forge can read `SEPOLIA_RPC_URL` and `PRIVATE_KEY`; repeat this loading step in each new deployment shell. The deployment script reads `PRIVATE_KEY` directly from the environment and never prints it. The command prints the public factory address and writes Foundry's public broadcast receipt under `contracts/broadcast/` (ignored by Git). Copy only the factory address into `NEXT_PUBLIC_FACTORY_ADDRESS`, restart the frontend, and verify that the home page says it is loading live Sepolia markets.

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
6. For cancellation testing on the replacement V1 deployment, leave another market unresolved until one hour after its resolution timestamp, cancel it from any wallet, then claim participant refunds and the creator remainder separately.
7. Record the factory, market, and transaction links from Sepolia Etherscan for the walkthrough.

## Sepolia V1 deployment

The immutable V1 contracts from source commit `6f817ad4ab1bfe45a4301e1fd2077b23cec2314a` were deployed and exercised on Sepolia on September 3, 2026. This is an unaudited testnet demonstration, not a production deployment.

- Factory: [`0x3864F1Cc752a428167C86840B1E139F2e51998Bf`](https://sepolia.etherscan.io/address/0x3864F1Cc752a428167C86840B1E139F2e51998Bf)
- Deployment transaction: [`0xb3d643738e7191ac027f71417c8d8f3916c6148c0241b577290bb4effdc586e6`](https://sepolia.etherscan.io/tx/0xb3d643738e7191ac027f71417c8d8f3916c6148c0241b577290bb4effdc586e6)
- Resolved happy-path market: [`0x6315051406ED1980031bFa08e2502bB217164994`](https://sepolia.etherscan.io/address/0x6315051406ED1980031bFa08e2502bB217164994)
- Pending cancellation-path market: [`0x2d2117CacB8223fF3a0780D320Ef6E4687B26dE7`](https://sepolia.etherscan.io/address/0x2d2117CacB8223fF3a0780D320Ef6E4687B26dE7)

![Locally hosted frontend displaying the two live Sepolia markets](docs/sepolia-deployment.png)

The factory deployment receipt succeeded in block `11626065`. Its address contains 8,648 bytes of runtime code, and ABI-compatible `marketCount()` and `allMarkets()` calls returned the two expected markets after creation. Explorer source-code verification has not been submitted.

The happy path covered independent creation and arbitration, two opposing purchases with quote/slippage protection, rejection of early and unauthorized resolution, rejection of trading at the close boundary, arbitrator resolution, winner and creator pull claims, and rejection of repeated claims. The factory reports both markets through `marketCount()` and `allMarkets()`, and the resolved market records two `SharesBought` events, 0.0007 ETH total collateral, 0.0002 ETH volume, and two bets.

Public happy-path transactions:

- [Create market](https://sepolia.etherscan.io/tx/0xc7947add458c43a0c7b5f28d2549b1693b640ab8b43e83a56c21297ecfbbd5f6)
- [Buy Yes](https://sepolia.etherscan.io/tx/0x3916b74bc0e4b5c2f6fded7a03719e18e87d020835cdd0566a8a314cb43f69f0) and [buy No](https://sepolia.etherscan.io/tx/0x54224f01d04c4b1c0c4b236fb0541c0218bdedc237a99bcb2d143206d828070e)
- [Resolve Yes](https://sepolia.etherscan.io/tx/0xd0db1f1cfe4d4bfe3a07a0eb865ed48264a1a85c5686328b199a0cd713944f18)
- [Winner claim](https://sepolia.etherscan.io/tx/0x189b6e711b20a1bbf380612140fd0d5552fd9e1b8c697d886a026565737ec537) and [creator remainder claim](https://sepolia.etherscan.io/tx/0x72cdbae2c5463142e51cf6e713b78d2466e2f622023dcf83e6866e9c32a37537)

The [cancellation-path market creation](https://sepolia.etherscan.io/tx/0x78c778976438cbaf334cacc8074b49da9749400fb2c5ec29e41b48c526820ca2) was deliberately left unresolved after [Yes](https://sepolia.etherscan.io/tx/0x7dd8fdeb6c69296cb7a5aad4f7f7cbb7f75c5b9bb1d76b2f00d76e48fc73f7e2) and [No](https://sepolia.etherscan.io/tx/0xe176bdb87d53b106bb8c86477cf50300f75c44f45d7d97c5284d5091d3336a29) purchases. Early cancellation was rejected, and its immutable seven-day grace period ends at **September 10, 2026 10:49:24 UTC**. Cancellation, participant refunds, creator remainder withdrawal, and repeat-claim rejection remain pending until that timestamp; the grace period was not shortened for testing.

### Replacement V1 deployment

The replacement V1 source reduces the cancellation grace period for newly deployed markets from seven days to one hour so the complete public cancellation workflow can be tested in a single session. This requires a new factory deployment: the original factory and its markets are immutable and retain their seven-day grace period. The original pending market remains an active liability and must still be cancelled and settled through its original contract after its existing deadline, even though the replacement deployment's accelerated market will serve as the V1 cancellation milestone evidence.

Replacement factory, accelerated cancellation-market, transaction, and result metadata will be added after the authorized Sepolia run. The run is limited to **0.02 Sepolia ETH** in aggregate gas and sent collateral.

The deployment and initial lifecycle charged approximately 0.007519 Sepolia ETH in gas plus sent collateral, below the authorized 0.025 ETH cap. A complete public-testnet lifecycle still requires externally supplied deployment credentials, test ETH, and independent creator/arbitrator/participant wallets. Local tests do not substitute for the public-network smoke test.

## Known limitations

CrowdCast is an unaudited student-project MVP for Sepolia test ETH only. It has no selling, transferable shares, ERC-20 collateral, fees, reputation system, or decentralized dispute process. The fixed-product arithmetic and long-running economic behavior require independent review before any use beyond a testnet demonstration.

The local contract suite exercises full-precision quote arithmetic, pull-payment claim ordering, rejected ETH transfers, and malicious re-entrant claim attempts. These tests improve demonstration confidence but do not constitute an audit.

Never use a wallet holding real funds for development. Sepolia ETH has no monetary value. The MVP intentionally excludes selling shares, ERC-20 collateral, reputation weighting, protocol fees, and decentralized disputes.
