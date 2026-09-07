"use client";

import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { appChain, appChainLabel } from "@/lib/chain";

function connectorLabel(id: string, name: string) {
  if (id === "injected") return "Browser wallet";
  if (id === "walletConnect") return "WalletConnect";
  return name;
}

export function WalletButton() {
  const { address, chainId, isConnected } = useAccount();
  const { connectors, connect, error, isPending, variables } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  if (isConnected && chainId !== appChain.id)
    return (
      <button
        className="wallet warn"
        onClick={() => switchChain({ chainId: appChain.id })}
      >
        Switch to {appChainLabel}
      </button>
    );
  if (isConnected)
    return (
      <button className="wallet" onClick={() => disconnect()}>
        {address?.slice(0, 6)}…{address?.slice(-4)}
      </button>
    );

  return (
    <div>
      <div aria-label="Connect wallet" className="walletOptions" role="group">
        {connectors.map((connector) => (
          <button
            className="wallet"
            disabled={isPending}
            key={connector.uid}
            onClick={() => connect({ connector })}
          >
            {isPending && variables?.connector === connector
              ? "Connecting…"
              : connectorLabel(connector.id, connector.name)}
          </button>
        ))}
      </div>
      {error && (
        <span className="walletError" role="alert">
          Wallet connection failed. Please try again.
        </span>
      )}
    </div>
  );
}
