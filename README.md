# CrowdCast Prediction Market

CrowdCast is a Sepolia-first Ethereum prediction market demonstration. Anyone can create a multi-outcome market, provide initial liquidity, buy outcome shares, inspect implied probabilities, and nominate a wallet that resolves the result. Winning shares redeem for test ETH.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `NEXT_PUBLIC_FACTORY_ADDRESS` after deploying `PredictionMarketFactory`. The interface includes a read-only demo catalog until a factory address is configured.

## Contracts

Contracts live in `contracts/src`. Install Foundry, then run:

```bash
forge test --root contracts
forge script contracts/script/Deploy.s.sol:Deploy --rpc-url "$SEPOLIA_RPC_URL" --broadcast
```

Never use a wallet holding real funds for development. Sepolia ETH has no monetary value. The MVP intentionally excludes selling shares, ERC-20 collateral, reputation weighting, protocol fees, and decentralized disputes.

