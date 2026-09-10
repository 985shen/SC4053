# Kronosight Prediction Market

Kronosight is an unaudited, Sepolia-only Ethereum prediction market demonstration. The deployed V4 baseline supports topic-tagged native-ETH and ERC-20 markets, primary purchases, a sell-only order book, and a reputation-weighted forecast signal. Requirement 5 has since been redefined as **reputation-weighted resolution voting**: the separately deployed V5 candidate adds an actual commit-reveal vote whose outcome resolves the market. V4 remains deployed and supported but does not satisfy the revised voting requirement. In V5–V7, reputation may influence which outcome wins but never changes collateralization or the rule that each winning share redeems for one smallest collateral unit.

**Current objective:** V7 deployment and its complete accelerated three-market
Sepolia matrix are complete. V7 corrected nested V4-to-V5 credential inheritance,
and all three live markets are fully settled with zero remaining collateral.
Earlier deployments remain immutable and independently supported.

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
npm run lint
npm run typecheck
npm run test
npm run contracts:test
npm run build
```

## Demonstration sequence

1. Configure the public V1.1–V5 and V7 factory addresses above, leave failed V6 empty unless performing historical inspection, start the app, connect a dedicated test wallet, and switch to Sepolia. Confirm that configured markets remain discoverable and version-labelled.
2. To demonstrate the revised requirement, use the configured V7 factory, choose Politics, Sports, Economics, or Technology, and create a market with two to eight unique outcomes, future close and resolution timestamps, an independent dispute arbitrator, and either test ETH or allowlisted V7 kSGD liquidity. Approve the V7 factory first when using kSGD.
3. Open the V7 market from separate established-participant wallets. Request primary quotes, approve the market for token purchases when applicable, buy opposing outcomes, and confirm that shares, collateral-derived probabilities, and the separately labelled reputation-weighted forecast update.
4. From a holder, create a fixed-price sell order that expires by `closeTime`; fill it partially or completely from another wallet, withdraw seller proceeds, and verify that shares and V7 net-exposure influence move to the buyer without creating new redemption liability.
5. Confirm primary purchases and order fills stop at `closeTime` and that the reputation-weighted signal freezes. Recover any remaining order escrow after the trading boundary.
6. At `resolutionTime`, established V7 participants with net exposure commit a salted outcome during the ten-minute commit period, reveal during the following ten minutes, and let anyone tally after the 30% quorum is met. Each voter is capped at 20% of total market voting weight, so one wallet cannot satisfy quorum alone. V5 uses one-day periods; do not apply those historical timings to V7.
7. Leave the V7 provisional result undisputed for ten minutes and finalize it permissionlessly, or have a revealing voter dispute it during that window and let the independent arbitrator select the final outcome. If voting stalls, permissionless cancellation becomes available after the commit, reveal, dispute, and ten-minute grace periods.
8. After resolution, finalize eligible topic-reputation observations, claim winner payouts, withdraw seller proceeds, and claim the creator remainder through separate pull-payment actions. On cancellation, claim holder refunds and creator remainder separately.
9. Record public factory, registry, token, market, and transaction links from Sepolia Etherscan. Never reuse real-value wallets or expose authenticated RPC credentials.

## Cumulative version policy

Kronosight versions are cumulative product baselines, not mutable upgrades: **V1.2 = A**, **V2 = A + B**, **V3 = A + B + C**, **V4 = A + B + C + the original forecasting interpretation**, and **V5 = V4 + the revised voting requirement**. Every new version preserves the preceding financial and safety behavior. Separate immutable deployments remain necessary for rollback and liability isolation; cumulative functionality does not permit moving positions or collateral between versions.

- V1.1 and V1.2 provide the native-ETH primary market, with seven-day and one-hour cancellation grace periods respectively. V1.2 is the V1-family baseline carried into V2.
- V2 retains all V1.2 behavior and adds the sell-only peer-to-peer order book.
- V3 retains native-ETH markets and the complete V2 order book while adding supported ERC-20 collateral as an additional per-market option.
- V4 retains every V3 market, trading, collateral, order-book, lifecycle, and settlement capability while adding topic-specific reputation and reputation-weighted signals.
- V5 retains V4 and replaces direct normal resolution with reputation-weighted commit-reveal voting. V4 remains historical and must never be relabelled as satisfying the revised Requirement 5.

A future version may remove prior behavior only through an explicit, separately approved requirement change with migration and fallback consequences documented before implementation. Its test suite must rerun the preceding version's behavioral matrix against the new implementation, plus tests for the new feature.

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

Kronosight is an unaudited student-project MVP for Sepolia only. Deployed V1.1 and V1.2 markets have no selling or transferable shares; the separately versioned V2 adds only sell-side order-book transfers. V3 adds native-ETH and allowlisted ERC-20 collateral and is deployed separately on Sepolia. Deployed V1–V4 have no decentralized resolution vote. V4 topic reputation is only a forecasting signal and never changes financial payouts. The deployed V5 candidate adds voting but remains disabled by default pending live validation; it still relies on its named arbitrator for disputed results and does not establish real-world identity. The fixed-product, token-transfer, order-book, voting, and long-running economic behavior require independent review before any use beyond a testnet demonstration.

The local contract suite exercises full-precision quote arithmetic, pull-payment claim ordering, rejected ETH transfers, and malicious re-entrant claim attempts. These tests improve demonstration confidence but do not constitute an audit.

Never use a wallet holding real funds for development. Sepolia ETH and kSGD have no monetary value. V1.1 and V1.2 exclude selling shares, and V2 should be enabled only with its separately configured factory address. Deployed V1.1, V1.2, and V2 markets use ETH collateral; the separately deployed V3 adds allowlisted ERC-20 collateral. V1–V3 exclude reputation weighting; V4 adds a separate topic-weighted forecast signal; deployed V5 adds resolution voting with an arbitrated dispute fallback but remains disabled by default pending live validation. All versions exclude protocol fees.
