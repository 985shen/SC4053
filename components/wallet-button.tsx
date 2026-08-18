"use client";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { sepolia } from "wagmi/chains";
export function WalletButton() {
  const { address, chainId, isConnected } = useAccount();
  const { connectors, connect } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  if (isConnected && chainId !== sepolia.id)
    return (
      <button
        className="wallet warn"
        onClick={() => switchChain({ chainId: sepolia.id })}
      >
        Switch to Sepolia
      </button>
    );
  return isConnected ? (
    <button className="wallet" onClick={() => disconnect()}>
      {address?.slice(0, 6)}…{address?.slice(-4)}
    </button>
  ) : (
    <button
      className="wallet"
      onClick={() => connect({ connector: connectors[0] })}
    >
      Connect wallet
    </button>
  );
}
