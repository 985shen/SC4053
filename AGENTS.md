# Prediction Market Agent Guide

This repository is a demonstrable Ethereum Sepolia prediction market. The MVP uses Next.js/TypeScript, wagmi/viem, and Solidity. Markets are created with ETH liquidity, two or more outcomes, deadlines, and an independent arbitrator. Purchases use a fully collateralized fixed-product market maker; selling, ERC-20 collateral, and reputation are deliberately deferred.

## Invariants
- Never loop over bettors. Claims are pull payments.
- Trading ends at `closeTime`; resolution starts at `resolutionTime`.
- Only the named arbitrator resolves. Anyone may cancel after the resolution grace period.
- One winning share redeems for one wei. Round quotes in favor of pool solvency.
- Never commit secrets. Sepolia configuration comes from environment variables.

## Commands
- `npm run dev` — run the web app
- `npm run lint` — lint TypeScript
- `npm run typecheck` — TypeScript validation
- `npm run test` — frontend tests
- `npm run build` — production build
- `npm run contracts:compile` — compile Solidity with Hardhat (Foundry-compatible sources are under `contracts/`)
- `forge test --root contracts` — contract tests when Foundry is installed

Use custom Solidity errors, checks-effects-interactions, accessible HTML, strict TypeScript, and minimal dependencies. Update `README.md` whenever setup or behavior changes.

