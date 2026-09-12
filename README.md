# Kronosight Prediction Market

Kronosight is an unaudited, Sepolia-only Ethereum prediction market demonstration. **V7 is the active baseline for new demonstrations, market creation, and live testing.** It supports topic-tagged native-ETH and ERC-20 markets, primary purchases, a sell-only order book, topic reputation, and reputation-weighted commit-reveal resolution voting. Reputation may influence which outcome wins but never changes collateralization or the rule that each winning share redeems for one smallest collateral unit.

V7 corrected nested V4-to-V5 credential inheritance, retains the accelerated
ten-minute lifecycle, and completed its three-market Sepolia matrix with zero
remaining collateral. V1.1–V6 are retained as immutable historical deployments;
their version-specific results are recorded in the deployment reports.
Market listings and detail pages present deadlines consistently in UTC as
`D Mon YYYY h:mm:ss AM/PM`.

See [PREREQUISITES.md](PREREQUISITES.md) for the complete software, wallet, Sepolia, environment, and dependency checklist.

## Quick start

Install Node.js 22.23.2 (which includes npm 10.9.8), then install the exact
dependency tree recorded in `package-lock.json`:

```bash
npm ci
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` in place of the
`cp` command. Use `npm install` only when intentionally updating dependencies
and commit the resulting `package.json` and `package-lock.json` changes
together. Do not use `--force` or `--legacy-peer-deps`.

The four pinned `@x402/*` packages satisfy optional peer imports in the
Coinbase dependency graph bundled by wagmi 2. They do not enable a Coinbase
connector. Browser wallets, including MetaMask, continue to use wagmi's
injected connector; WalletConnect remains optional. A clean install may report
upstream deprecation and React peer warnings from wagmi's connector bundle, but
these warnings do not indicate a failed install. The validated commands below
must still complete without missing-module errors.

Configure `.env.local` without committing it:

```dotenv
NEXT_PUBLIC_FACTORY_ADDRESS=0xaCBbddeB46D9D973Ea0Ac15fd55BE862023CB144,0x3864F1Cc752a428167C86840B1E139F2e51998Bf
NEXT_PUBLIC_V2_FACTORY_ADDRESS=0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E
NEXT_PUBLIC_V3_FACTORY_ADDRESS=0xB60cEb9a8393E3E8e5876f58bEc4f2Fa3E893b64
NEXT_PUBLIC_V4_FACTORY_ADDRESS=0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2
NEXT_PUBLIC_V6_FACTORY_ADDRESS=
NEXT_PUBLIC_V7_FACTORY_ADDRESS=0xbF4aAeaAa4bc7c67365Da6E0deaF0580dba4f383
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
- [Cumulative version policy](docs/cumulative-version-policy.md)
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
# Historical V7 read-only deployment preflight; V7 is already deployed:
bash scripts/forge.sh script script/DeployV7.s.sol:DeployV7 --rpc-url "$SEPOLIA_RPC_URL"
```

Only source an `.env.local` file that you created and control because sourcing executes shell syntax. `set -a` exports the file's assignments without printing them so Forge can read `SEPOLIA_RPC_URL` and the role-specific private-key variables; repeat this loading step in each new deployment shell. Every versioned deployment script reads `DEPLOYER_PRIVATE_KEY`, while live testing uses the separately configured creator, arbitrator, and participant keys. The scripts never print those values. A command without `--broadcast` is the required read-only preflight. Broadcasting always requires separate explicit authorization and a maximum aggregate Sepolia-ETH spend. A broadcast writes Foundry's public receipt under `contracts/broadcast/` (ignored by Git). Add each verified factory to its matching version variable, newest first, and never remove a factory that owns liabilities. Restart the frontend and verify that it labels and loads markets from every configured version. The existing V4 deployment addresses and evidence are recorded in the [V4 Sepolia report](docs/deployments/sepolia-v4.md).

Run all local checks before deployment:

```bash
npm run format:check
npm run docs:check
npm run lint
npm run typecheck
npm run test
npm run contracts:test
npm run build
```

## Demonstration sequence

1. Configure the V7 factory address above, start the app, connect a dedicated test wallet, and switch to Sepolia. Configure an earlier factory only when historical inspection is required; leave V6 empty for normal use.
2. To demonstrate the revised requirement, use the configured V7 factory, choose Politics, Sports, Economics, or Technology, and create a market with two to eight unique outcomes, future close and resolution timestamps, an independent dispute arbitrator, and either test ETH or allowlisted V7 kSGD liquidity. Approve the V7 factory first when using kSGD.
3. Open the V7 market from separate established-participant wallets. Request primary quotes, approve the market for token purchases when applicable, buy opposing outcomes, and confirm that shares, collateral-derived probabilities, and the separately labelled reputation-weighted forecast update.
4. From a holder, create a fixed-price sell order that expires by `closeTime`; fill it partially or completely from another wallet, withdraw seller proceeds, and verify that shares and V7 net-exposure influence move to the buyer without creating new redemption liability.
5. Confirm primary purchases and order fills stop at `closeTime` and that the reputation-weighted signal freezes. Recover any remaining order escrow after the trading boundary.
6. At `resolutionTime`, established V7 participants with net exposure commit a salted outcome during the ten-minute commit period, reveal during the following ten minutes, and let anyone tally after the 30% quorum is met. Each voter is capped at 20% of total market voting weight, so one wallet cannot satisfy quorum alone. V5 uses one-day periods; do not apply those historical timings to V7.
7. Leave the V7 provisional result undisputed for ten minutes and finalize it permissionlessly, or have a revealing voter dispute it during that window and let the independent arbitrator select the final outcome. If voting stalls, permissionless cancellation becomes available after the commit, reveal, dispute, and ten-minute grace periods.
8. After resolution, finalize eligible topic-reputation observations, claim winner payouts, withdraw seller proceeds, and claim the creator remainder through separate pull-payment actions. On cancellation, claim holder refunds and creator remainder separately.
9. Record public factory, registry, token, market, and transaction links from Sepolia Etherscan. Never reuse real-value wallets or expose authenticated RPC credentials.

## Sepolia deployment reports

Public addresses, lifecycle results, spend accounting, screenshots, and transaction manifests are maintained separately:

- [V1.1 and V1.2](docs/deployments/sepolia-v1.md)
- [V2](docs/deployments/sepolia-v2.md)
- [V3](docs/deployments/sepolia-v3.md)
- [V4](docs/deployments/sepolia-v4.md)
- [V5](docs/deployments/sepolia-v5.md)
- [V6](docs/deployments/sepolia-v6.md)
- [V7](docs/deployments/sepolia-v7.md)

## Known limitations

Kronosight is an unaudited student-project MVP for Sepolia only. V7 is the active demonstration baseline and remains dependent on its named arbitrator for disputed results; it does not establish real-world identity. Earlier versions expose only the capabilities documented in their deployment reports and are not recommended for new market creation. The fixed-product, token-transfer, order-book, voting, and long-running economic behavior require independent review before any use beyond a testnet demonstration.

The local contract suite exercises full-precision quote arithmetic, pull-payment claim ordering, rejected ETH transfers, and malicious re-entrant claim attempts. These tests improve demonstration confidence but do not constitute an audit.

Never use a wallet holding real funds for development. Sepolia ETH and kSGD have no monetary value. Use V7 for new demonstrations and configure older factories only for historical inspection. All versions exclude protocol fees.
