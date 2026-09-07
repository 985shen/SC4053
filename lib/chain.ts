import { defineChain } from "viem";
import { sepolia } from "wagmi/chains";

const localRpcUrl = process.env.NEXT_PUBLIC_LOCAL_RPC_URL?.trim();

export const isLocalChain = Boolean(localRpcUrl);

export const localAnvil = defineChain({
  id: 31_337,
  name: "Local Anvil",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [localRpcUrl || "http://127.0.0.1:8545"] } },
  testnet: true,
});

export const appChain = isLocalChain ? localAnvil : sepolia;

export const appRpcUrl =
  localRpcUrl || process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL?.trim();

export const appChainLabel = isLocalChain ? "Local Anvil" : "Sepolia";

export function transactionExplorerUrl(hash: string) {
  return isLocalChain ? undefined : `https://sepolia.etherscan.io/tx/${hash}`;
}
