"use client";

import Link from "next/link";
import { useReadContracts } from "wagmi";
import { useEffect, useMemo, useState } from "react";
import { formatEther, formatUnits, zeroAddress } from "viem";
import {
  configuredFactories,
  erc20Abi,
  factoryAbi,
  factoryConfigurationError,
  marketAbi,
  v2MarketAbi,
  v3MarketAbi,
} from "@/lib/contracts";

type MarketFilter = "All" | "Open" | "Closed";

export function OnchainMarkets({ filter = "All" }: { filter?: string }) {
  const [now, setNow] = useState(() => Date.now());
  const factories = useReadContracts({
    contracts: configuredFactories.map((factory) => ({
      address: factory.address,
      abi: factoryAbi,
      functionName: "allMarkets" as const,
    })),
    query: { enabled: Boolean(configuredFactories.length) },
  });
  const marketEntries = useMemo(() => {
    const entries = (factories.data ?? []).flatMap((result, index) =>
      result.status === "success"
        ? result.result.map((address) => ({
            address,
            version: configuredFactories[index].version,
          }))
        : [],
    );
    return entries.filter(
      (entry, index) =>
        entries.findIndex(
          (candidate) =>
            candidate.address.toLowerCase() === entry.address.toLowerCase() &&
            candidate.version === entry.version,
        ) === index,
    );
  }, [factories.data]);

  const markets = useReadContracts({
    contracts: marketEntries.flatMap(({ address, version }) => {
      const abi =
        version === "v3"
          ? v3MarketAbi
          : version === "v2"
            ? v2MarketAbi
            : marketAbi;
      return [
        { address, abi, functionName: "question" as const },
        { address, abi, functionName: "outcomes" as const },
        { address, abi, functionName: "totalCollateral" as const },
        { address, abi, functionName: "closeTime" as const },
        { address, abi, functionName: "resolutionTime" as const },
        { address, abi, functionName: "status" as const },
        { address, abi, functionName: "probabilities" as const },
        { address, abi, functionName: "totalBets" as const },
        { address, abi, functionName: "GRACE_PERIOD" as const },
      ];
    }),
    query: { enabled: Boolean(marketEntries.length) },
  });
  const v3Entries = marketEntries.filter((entry) => entry.version === "v3");
  const v3Collateral = useReadContracts({
    contracts: v3Entries.flatMap(({ address }) => [
      { address, abi: v3MarketAbi, functionName: "collateralToken" as const },
      {
        address,
        abi: v3MarketAbi,
        functionName: "collateralDecimals" as const,
      },
    ]),
    query: { enabled: Boolean(v3Entries.length) },
  });
  const v3Symbols = useReadContracts({
    contracts: v3Entries.flatMap((_, index) => {
      const token = v3Collateral.data?.[index * 2]?.result as
        | `0x${string}`
        | undefined;
      return token && token !== zeroAddress
        ? [{ address: token, abi: erc20Abi, functionName: "symbol" as const }]
        : [];
    }),
    query: { enabled: Boolean(v3Collateral.data) },
  });

  useEffect(() => {
    const boundaries = marketEntries
      .map((_, index) => markets.data?.[index * 9 + 3]?.result)
      .filter((closeTime): closeTime is bigint => typeof closeTime === "bigint")
      .map((closeTime) => Number(closeTime) * 1000)
      .filter((boundary) => boundary > now);
    if (!boundaries.length) return;

    const nextBoundary = Math.min(...boundaries);
    const maximumDelay = 2_147_483_647;
    const timeout = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(nextBoundary - now + 50, maximumDelay),
    );
    return () => window.clearTimeout(timeout);
  }, [marketEntries, markets.data, now]);

  if (factoryConfigurationError) {
    return (
      <p className="chainNotice error" role="alert">
        A configured V1-family, V2, or V3 factory is not a valid Ethereum
        address.
      </p>
    );
  }
  if (!configuredFactories.length) {
    return (
      <p className="chainNotice">
        Demo catalog · configure a Sepolia factory address to load live markets.
      </p>
    );
  }
  const factoryReadFailed =
    factories.isError ||
    factories.data?.some((result) => result.status === "failure");
  if (factoryReadFailed)
    return (
      <div className="chainNotice" role="alert">
        <p>Unable to load the configured factory from Sepolia.</p>
        <button className="add" onClick={() => factories.refetch()}>
          Retry
        </button>
      </div>
    );
  if (factories.isLoading)
    return <p className="chainNotice">Loading Sepolia markets…</p>;
  if (!marketEntries.length)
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

  const v3CollateralReadFailed =
    v3Entries.length > 0 &&
    (v3Collateral.isError ||
      v3Collateral.data?.some((result) => result.status === "failure"));
  if (v3CollateralReadFailed)
    return (
      <div className="chainNotice" role="alert">
        <p>Some V3 collateral details could not be loaded from Sepolia.</p>
        <button className="add" onClick={() => v3Collateral.refetch()}>
          Retry
        </button>
      </div>
    );
  const v3CollateralLoading =
    v3Entries.length > 0 &&
    (v3Collateral.isLoading ||
      !v3Collateral.data ||
      v3Collateral.data.length !== v3Entries.length * 2);
  if (v3CollateralLoading)
    return <p className="chainNotice">Loading V3 collateral details…</p>;

  const normalizedFilter: MarketFilter =
    filter === "Open" || filter === "Closed" ? filter : "All";
  const visibleEntries = marketEntries.filter((_, index) => {
    if (normalizedFilter === "All") return true;
    const offset = index * 9;
    const closeTime = markets.data?.[offset + 3]?.result as bigint;
    const status = Number(markets.data?.[offset + 5]?.result ?? 0);
    const isOpen = status === 0 && now < Number(closeTime) * 1000;
    return normalizedFilter === "Open" ? isOpen : !isOpen;
  });

  return (
    <div className="chainSection">
      <p className="eyebrow">LIVE ON SEPOLIA</p>
      <div className="grid">
        {visibleEntries.map(({ address, version }) => {
          const index = marketEntries.findIndex(
            (entry) => entry.address === address && entry.version === version,
          );
          const offset = index * 9;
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
          const resolutionTime = markets.data?.[offset + 4]?.result as
            | bigint
            | undefined;
          const status = Number(markets.data?.[offset + 5]?.result ?? 0);
          const probabilities = markets.data?.[offset + 6]?.result as
            | bigint[]
            | undefined;
          const totalBets = markets.data?.[offset + 7]?.result as
            | bigint
            | undefined;
          const gracePeriod = markets.data?.[offset + 8]?.result as
            | bigint
            | undefined;
          const versionLabel =
            version === "v3"
              ? "V3"
              : version === "v2"
                ? "V2"
                : gracePeriod === 7n * 24n * 60n * 60n
                  ? "V1.1"
                  : gracePeriod === 60n * 60n
                    ? "V1.2"
                    : "V1";
          const v3Index = v3Entries.findIndex(
            (entry) => entry.address.toLowerCase() === address.toLowerCase(),
          );
          const token =
            version === "v3"
              ? (v3Collateral.data?.[v3Index * 2]?.result as
                  | `0x${string}`
                  | undefined)
              : undefined;
          const decimals =
            version === "v3"
              ? Number(v3Collateral.data?.[v3Index * 2 + 1]?.result ?? 18)
              : 18;
          const tokenIndex = v3Entries.slice(0, v3Index).filter((_, index) => {
            const precedingToken = v3Collateral.data?.[index * 2]?.result;
            return precedingToken && precedingToken !== zeroAddress;
          }).length;
          const symbol =
            token && token !== zeroAddress
              ? ((v3Symbols.data?.[tokenIndex]?.result as string | undefined) ??
                "ERC-20")
              : "ETH";
          const tradingClosed = closeTime
            ? now >= Number(closeTime) * 1000
            : false;
          const statusLabel =
            status === 1
              ? "Resolved"
              : status === 2
                ? "Cancelled"
                : tradingClosed
                  ? "Awaiting resolution"
                  : "Open";
          return (
            <Link
              className="card"
              href={`/markets/${address}?version=${version}`}
              key={`${version}-${address}`}
            >
              <div className="cardTop">
                <span
                  className={`badge ${statusLabel === "Open" ? "live" : ""}`}
                >
                  {statusLabel}
                </span>
                <span className="volume">
                  {versionLabel} ·{" "}
                  {collateral
                    ? version === "v3"
                      ? formatUnits(collateral, decimals)
                      : formatEther(collateral)
                    : "0"}{" "}
                  {symbol}
                </span>
              </div>
              <h3>{question ?? "Loading market…"}</h3>
              <div className="outcomes">
                {outcomes?.map((name, outcomeIndex) => {
                  const probability =
                    Number((probabilities?.[outcomeIndex] ?? 0n) / 10n ** 14n) /
                    100;
                  return (
                    <div className="outcome" key={name}>
                      <div>
                        <span className={`dot d${outcomeIndex}`} />
                        {name}
                      </div>
                      <strong>{probability.toFixed(2)}%</strong>
                      <div className="bar">
                        <i style={{ width: `${probability}%` }} />
                      </div>
                    </div>
                  );
                }) ?? <p>Loading outcomes…</p>}
              </div>
              <div className="meta">
                <span>
                  Trading closes
                  <strong>
                    {closeTime
                      ? new Date(Number(closeTime) * 1000).toLocaleString()
                      : "—"}
                  </strong>
                </span>
                <span>
                  Resolves
                  <strong>
                    {resolutionTime
                      ? new Date(Number(resolutionTime) * 1000).toLocaleString()
                      : "—"}
                  </strong>
                </span>
                <span>
                  Bets<strong>{totalBets?.toString() ?? "0"}</strong>
                </span>
              </div>
            </Link>
          );
        })}
      </div>
      {!visibleEntries.length && (
        <p className="chainNotice">
          No {normalizedFilter.toLowerCase()} live markets.
        </p>
      )}
    </div>
  );
}
