"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, createConfig, http } from "wagmi";
import { injected, walletConnect } from "wagmi/connectors";
import { useState } from "react";
import { isLocalChain, localAnvil } from "@/lib/chain";
import { sepolia } from "wagmi/chains";

const walletConnectProjectId =
  process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID?.trim();
const connectors = [
  injected(),
  ...(walletConnectProjectId
    ? [
        walletConnect({
          projectId: walletConnectProjectId,
          showQrModal: true,
        }),
      ]
    : []),
];

const config = isLocalChain
  ? createConfig({
      chains: [localAnvil],
      connectors,
      transports: { [localAnvil.id]: http(localAnvil.rpcUrls.default.http[0]) },
      ssr: true,
    })
  : createConfig({
      chains: [sepolia],
      connectors,
      transports: {
        [sepolia.id]: http(process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL?.trim()),
      },
      ssr: true,
    });

export function Providers({ children }: { children: React.ReactNode }) {
  const [query] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={query}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
