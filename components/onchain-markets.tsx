"use client";

import Link from "next/link";
import { useReadContract, useReadContracts } from "wagmi";
import { formatEther, type Address } from "viem";
import {
  factoryAbi,
  factoryAddress,
  factoryConfigurationError,
  marketAbi,
} from "@/lib/contracts";

export function OnchainMarkets() {
  const factory = useReadContract({
    address: factoryAddress,
    abi: factoryAbi,
    functionName: "allMarkets",
    query: { enabled: Boolean(factoryAddress) },
  });
  const { data: addresses } = factory;

  const markets = useReadContracts({
    contracts: (addresses ?? []).flatMap((address) => [
      { address, abi: marketAbi, functionName: "question" as const },
      { address, abi: marketAbi, functionName: "outcomes" as const },
      { address, abi: marketAbi, functionName: "totalCollateral" as const },
      { address, abi: marketAbi, functionName: "closeTime" as const },
    ]),
    query: { enabled: Boolean(addresses?.length) },
  });

  if (factoryConfigurationError) {
    return (
      <p className="chainNotice error" role="alert">
        NEXT_PUBLIC_FACTORY_ADDRESS is not a valid Ethereum address.
      </p>
    );
  }
  if (!factoryAddress) {
    return (
      <p className="chainNotice">
        Demo catalog · configure a Sepolia factory address to load live markets.
      </p>
    );
  }
  if (factory.isError)
    return (
      <div className="chainNotice" role="alert">
        <p>Unable to load the configured factory from Sepolia.</p>
        <button className="add" onClick={() => factory.refetch()}>
          Retry
        </button>
      </div>
    );
  if (factory.isLoading)
    return <p className="chainNotice">Loading Sepolia markets…</p>;
  if (!addresses?.length)
    return (
      <p className="chainNotice">
        No on-chain markets yet. Create the first one.
      </p>
    );

  const marketReadFailed =
    markets.isError ||
    markets.data?.some((result) => result.status === "failure");
  if (marketReadFailed)
    return (
      <div className="chainNotice" role="alert">
        <p>Some market details could not be loaded from Sepolia.</p>
        <button className="add" onClick={() => markets.refetch()}>
          Retry
        </button>
      </div>
    );

  return (
    <div className="chainSection">
      <p className="eyebrow">LIVE ON SEPOLIA</p>
      <div className="grid">
        {addresses.map((address: Address, index: number) => {
          const offset = index * 4;
          const question = markets.data?.[offset]?.result as string | undefined;
          const outcomes = markets.data?.[offset + 1]?.result as
            | string[]
            | undefined;
          const collateral = markets.data?.[offset + 2]?.result as
            | bigint
            | undefined;
          const closeTime = markets.data?.[offset + 3]?.result as
            | bigint
            | undefined;
          return (
            <Link className="card" href={`/markets/${address}`} key={address}>
              <div className="cardTop">
                <span className="badge live">On-chain</span>
                <span className="volume">
                  {collateral ? formatEther(collateral) : "0"} ETH
                </span>
              </div>
              <h3>{question ?? "Loading market…"}</h3>
              <p>{outcomes?.join(" · ") ?? "Loading outcomes…"}</p>
              <div className="meta">
                <span>
                  Trading closes
                  <strong>
                    {closeTime
                      ? new Date(Number(closeTime) * 1000).toLocaleString()
                      : "—"}
                  </strong>
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
