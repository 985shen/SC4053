# Cursor Cloud Agent setup

[Back to the project README](../README.md)

## Provisioning

The repository-managed `.cursor/environment.json` prepares Cursor Cloud Agent environments automatically. Its install step runs `npm ci` and `npm run contracts:compile`, and its `dev` terminal starts `npm run dev` with the Next.js application exposed on port 3000. The first environment build requires internet access to download npm packages and the pinned Solidity compiler.

## Safe configuration

Cloud Agents start in the safe demo-catalog mode unless factory addresses are supplied through the environment. Live Sepolia discovery and contract deployment still require the variables in the main [quick start](../README.md#quick-start). Add secrets through the Cloud Agent environment settings; never place a private key, seed phrase, or credentialed RPC URL in `.cursor/environment.json` or any committed file.

## Wallet connectivity

Browser-injected wallets are always available. Set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` to a project ID from WalletConnect Cloud to additionally enable the WalletConnect QR-code option; when it is empty, the application omits WalletConnect without disabling injected wallets.
The frontend uses viem's default Sepolia transport when `NEXT_PUBLIC_SEPOLIA_RPC_URL` is empty. Set it to a credential-free public Sepolia endpoint if that default is unavailable in the local environment; never expose an authenticated RPC URL through a `NEXT_PUBLIC_` variable.

## Related documentation

General application behavior is documented in the [frontend guide](frontend.md). Public-network contract history is in the [Sepolia deployment reports](deployments/README.md).
