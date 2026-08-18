# CrowdCast Prediction Market

CrowdCast is a Sepolia-first Ethereum prediction market demonstration. Anyone can create a multi-outcome market, provide initial liquidity, buy outcome shares, inspect implied probabilities, and nominate a wallet that resolves the result. Winning shares redeem for test ETH.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `NEXT_PUBLIC_FACTORY_ADDRESS` after deploying `PredictionMarketFactory`. Until it is configured, the interface keeps live actions disabled and clearly labels its sample catalog as demo data. Once configured, it discovers markets from the factory and supports on-chain creation, quoting, purchases, arbitration, cancellation, and claims.

## Contracts

Contracts live in `contracts/src`. The npm-installed Foundry binary and pinned Solidity compiler can be used with:

```bash
npm run contracts:compile
npm run contracts:test
bash scripts/forge.sh script script/Deploy.s.sol:Deploy --rpc-url "$SEPOLIA_RPC_URL" --broadcast
```

Run all local checks before deployment:

```bash
npm run lint
npm run typecheck
npm run test
npm run contracts:test
npm run build
```

Never use a wallet holding real funds for development. Sepolia ETH has no monetary value. The MVP intentionally excludes selling shares, ERC-20 collateral, reputation weighting, protocol fees, and decentralized disputes.
