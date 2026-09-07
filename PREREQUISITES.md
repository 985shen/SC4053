# Kronosight prerequisites and dependencies

This checklist covers the software, accounts, network access, and configuration required to run Kronosight locally or demonstrate its complete lifecycle on Ethereum Sepolia. Kronosight is a testnet-only application; never use a wallet containing real assets.

## 1. Local software

### Required for the frontend

- **Git** to clone and update the repository.
- **Node.js 20 LTS or newer** and the bundled **npm** command. The project dependencies and exact transitive versions are recorded in `package-lock.json`.
- A modern browser such as Chrome, Firefox, Brave, or Edge.
- Internet access during the first installation so npm can download packages.

Confirm the tools are available:

```bash
git --version
node --version
npm --version
```

Install the JavaScript dependencies from the lockfile:

```bash
npm ci
```

Use `npm install` instead only when intentionally updating dependencies and the lockfile.

### Additional requirements for Solidity commands

- A Linux x86-64 environment, or Windows Subsystem for Linux (WSL), because `scripts/forge.sh` downloads the Linux Solidity 0.8.24 compiler.
- **Bash**, **curl**, and permission to execute downloaded binaries.
- Internet access on the first contract compile so the script can download the pinned `solc` 0.8.24 binary from the official Solidity GitHub release.

Foundry does not need a separate global installation. `@foundry-rs/forge` is installed through npm, while `scripts/forge.sh` selects the repository-local Forge executable and pinned compiler.

## 2. Runtime dependencies

The application installs these primary runtime packages through npm:

| Dependency                    | Purpose                                       |
| ----------------------------- | --------------------------------------------- |
| Next.js, React, and React DOM | Web application and user interface            |
| wagmi                         | React wallet and Ethereum hooks               |
| viem                          | Ethereum RPC, ABI, and transaction utilities  |
| TanStack Query                | Caching and synchronization for contract data |

Testing, linting, formatting, TypeScript, Foundry, and their exact versions are development dependencies in `package.json` and `package-lock.json`. Do not install them globally.

## 3. Wallets and Sepolia resources

The demo catalog can be viewed without a wallet or deployed contract. Live contract actions require:

- A browser-injected EVM wallet, such as MetaMask, or a WalletConnect-compatible wallet.
- The wallet configured for **Ethereum Sepolia** (chain ID `11155111`).
- Sepolia test ETH for contract deployment, initial market liquidity, purchases, and transaction gas.
- Dedicated development accounts that hold no real assets.
- Separate addresses for the market creator and independent arbitrator. Additional participant wallets are recommended for demonstrating purchases and claims.
- A Sepolia JSON-RPC endpoint from a provider or a self-hosted node.

Optional WalletConnect support also requires a project ID from WalletConnect Cloud. An injected browser wallet remains available when no WalletConnect project ID is configured.

## 4. Environment configuration

Copy the template before starting the application:

```bash
cp .env.example .env.local
```

Configure only the values needed for the selected workflow:

| Variable                               | Required when           | Description                                             |
| -------------------------------------- | ----------------------- | ------------------------------------------------------- |
| `NEXT_PUBLIC_FACTORY_ADDRESS`          | Using live markets      | Comma-separated, newest-first Sepolia factory addresses |
| `NEXT_PUBLIC_V2_FACTORY_ADDRESS`       | Discovering V2          | Separately versioned V2 factory list                    |
| `NEXT_PUBLIC_V3_FACTORY_ADDRESS`       | Discovering V3          | Native/token V3 factory list                            |
| `NEXT_PUBLIC_V4_FACTORY_ADDRESS`       | Discovering V4          | Deployed forecasting-reputation V4 factory list         |
| `NEXT_PUBLIC_V5_FACTORY_ADDRESS`       | Developing V5           | Local voting-enabled V5 factory list                    |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | Offering WalletConnect  | Public WalletConnect Cloud project ID                   |
| `NEXT_PUBLIC_SEPOLIA_RPC_URL`          | Overriding browser RPC  | Credential-free public Sepolia endpoint                 |
| `SEPOLIA_RPC_URL`                      | Deploying contracts     | HTTPS or WebSocket endpoint for Ethereum Sepolia        |
| `DEPLOYER_PRIVATE_KEY`                 | Deploying any version   | Dedicated Sepolia-only deployment key                   |
| `CREATOR_PRIVATE_KEY`                  | V5 live testing         | Separate market-creator key                             |
| `ARBITRATOR_PRIVATE_KEY`               | V5 live testing         | Separate independent-arbitrator key                     |
| `PARTICIPANT_ONE_PRIVATE_KEY`          | V5 live testing         | First participant and voter key                         |
| `PARTICIPANT_TWO_PRIVATE_KEY`          | V5 live testing         | Second participant and voter key                        |
| `V4_REPUTATION_REGISTRY`               | V5 deployment preflight | Read-only source of established V4 reputation           |

`NEXT_PUBLIC_` values are intentionally embedded in browser code and must not contain secrets. In particular, only use a credential-free endpoint for `NEXT_PUBLIC_SEPOLIA_RPC_URL`. Role-specific private keys, RPC credentials, seed phrases, and `.env.local` must never be printed, shared, or committed. Confirm secret availability without displaying values:

```bash
set -a
source .env.local
set +a

test -n "${SEPOLIA_RPC_URL:-}" && echo "SEPOLIA_RPC_URL is configured"
for name in DEPLOYER_PRIVATE_KEY CREATOR_PRIVATE_KEY ARBITRATOR_PRIVATE_KEY \
  PARTICIPANT_ONE_PRIVATE_KEY PARTICIPANT_TWO_PRIVATE_KEY; do
  test -n "${!name:-}" && echo "$name is configured"
done
```

`source` executes shell syntax, so only load the `.env.local` file you created and control. `set -a` exports its assignments to child processes such as Forge without printing their values. Run these commands in each new deployment shell; Next.js reads `.env.local` itself, but Forge does not.

Restart the development server after changing a `NEXT_PUBLIC_` variable.

## 5. Run modes

### Demo catalog only

No blockchain configuration is required. Leave every `NEXT_PUBLIC_*_FACTORY_ADDRESS` empty, then run:

```bash
npm run dev
```

The interface explicitly labels sample data as a demo and disables live contract actions.

### Live Sepolia application

Configure each independently versioned factory through its matching variable and start the frontend. The newest configured version receives creation transactions while discovery includes all configured factories. V5 is local-only until separately authorized and verified:

```bash
npm run dev
```

Open `http://localhost:3000`, connect a wallet, and switch it to Sepolia when prompted.

### Preflight a V5 factory suite

The V5 preflight requires the deployment-only variables plus the verified V4 reputation-registry address. Never place a real-asset private key in this environment. Do not add `--broadcast` without explicit authorization and an aggregate Sepolia-ETH spending cap.

```bash
set -a
source .env.local
set +a

npm run contracts:compile
bash scripts/forge.sh script script/DeployV5.s.sol:DeployV5 \
  --rpc-url "$SEPOLIA_RPC_URL"
```

After an authorized and verified deployment, prepend the resulting factory to `NEXT_PUBLIC_V5_FACTORY_ADDRESS`. Retain every older factory that owns markets or liabilities. Foundry broadcast output may include public transaction metadata but is ignored by Git.

## 6. Validation checklist

Before a demonstration or deployment, run:

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run contracts:compile
npm run contracts:test
npm run build
```

All checks should pass before using the application. A successful local test suite does not replace a Sepolia smoke test with the intended creator, arbitrator, and participant wallets.

## 7. Common setup problems

- **Live actions are disabled:** configure a valid Sepolia `NEXT_PUBLIC_FACTORY_ADDRESS` and restart Next.js.
- **WalletConnect is absent:** configure `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`; otherwise use an injected wallet.
- **Wrong-network warning:** switch the connected wallet to Ethereum Sepolia.
- **Insufficient funds:** obtain Sepolia test ETH; do not substitute mainnet ETH.
- **Contract compiler download fails:** verify Linux/WSL, `curl`, executable permissions, and access to GitHub releases.
- **RPC or transaction errors:** verify the endpoint targets Sepolia, the factory address belongs to Sepolia, and the sending wallet has enough test ETH for value plus gas.
