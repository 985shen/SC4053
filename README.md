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
SEPOLIA_RPC_URL=https://your-sepolia-rpc.example
PRIVATE_KEY=your_dedicated_sepolia_deployer_key
```

Use a dedicated Sepolia-only wallet. Never use or commit a wallet that controls real assets. `SEPOLIA_RPC_URL` and `PRIVATE_KEY` are consumed only by deployment tooling; browser-accessible configuration must use the `NEXT_PUBLIC_` variables.

### Cursor Cloud Agent

The repository-managed `.cursor/environment.json` prepares Cursor Cloud Agent environments automatically. Its install step runs `npm ci` and `npm run contracts:compile`, and its `dev` terminal starts `npm run dev` with the Next.js application exposed on port 3000. The first environment build requires internet access to download npm packages and the pinned Solidity compiler.

Cloud Agents start in the safe demo-catalog mode unless `NEXT_PUBLIC_FACTORY_ADDRESS` is supplied through the environment. Live Sepolia discovery and contract deployment still require the externally configured variables described above. Add secrets through the Cloud Agent environment settings; never place a private key, seed phrase, or credentialed RPC URL in `.cursor/environment.json` or any committed file.

Browser-injected wallets are always available. Set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` to a project ID from WalletConnect Cloud to additionally enable the WalletConnect QR-code option; when it is empty, the application omits WalletConnect without disabling injected wallets.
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
6. For cancellation testing, leave another market unresolved until seven days after its resolution timestamp, cancel it from any wallet, then claim participant refunds and the creator remainder separately.
7. Record the factory, market, and transaction links from Sepolia Etherscan for the walkthrough.

No Sepolia factory address is committed to this repository. A deployment and complete public-testnet lifecycle require externally supplied `SEPOLIA_RPC_URL`, `PRIVATE_KEY`, test ETH, and at least the creator/arbitrator/participant wallets. Local tests do not substitute for this public-network smoke test.

## Known limitations

CrowdCast is an unaudited student-project MVP for Sepolia test ETH only. It has no selling, transferable shares, ERC-20 collateral, fees, reputation system, or decentralized dispute process. The fixed-product arithmetic and long-running economic behavior require independent review before any use beyond a testnet demonstration.

The local contract suite exercises full-precision quote arithmetic, pull-payment claim ordering, rejected ETH transfers, and malicious re-entrant claim attempts. These tests improve demonstration confidence but do not constitute an audit.

Never use a wallet holding real funds for development. Sepolia ETH has no monetary value. The MVP intentionally excludes selling shares, ERC-20 collateral, reputation weighting, protocol fees, and decentralized disputes.
