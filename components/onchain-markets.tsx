"use client";

import Link from "next/link";
import { useReadContracts } from "wagmi";
import { useEffect, useMemo, useState } from "react";
import { formatEther, formatUnits, zeroAddress } from "viem";
import { formatMarketDateTime } from "@/lib/date-time";
import {
  configuredFactories,
  erc20Abi,
  factoryAbi,
  factoryConfigurationError,
  marketAbi,
  v2MarketAbi,
  v3MarketAbi,
  v4MarketAbi,
  v5MarketAbi,
  v6MarketAbi,
  v7MarketAbi,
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
        version === "v7"
          ? v7MarketAbi
          : version === "v6"
            ? v6MarketAbi
            : version === "v5"
              ? v5MarketAbi
              : version === "v4"
                ? v4MarketAbi
                : version === "v3"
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
  const collateralEntries = marketEntries.filter(
    (entry) =>
      entry.version === "v3" ||
      entry.version === "v4" ||
      entry.version === "v5" ||
      entry.version === "v6" ||
      entry.version === "v7",
  );
  const collateralMetadata = useReadContracts({
    contracts: collateralEntries.flatMap(({ address, version }) => [
      {
        address,
        abi:
          version === "v7"
            ? v7MarketAbi
            : version === "v6"
              ? v6MarketAbi
              : version === "v5"
                ? v5MarketAbi
                : version === "v4"
                  ? v4MarketAbi
                  : v3MarketAbi,
        functionName: "collateralToken" as const,
      },
      {
        address,
        abi:
          version === "v7"
            ? v7MarketAbi
            : version === "v6"
              ? v6MarketAbi
              : version === "v5"
                ? v5MarketAbi
                : version === "v4"
                  ? v4MarketAbi
                  : v3MarketAbi,
        functionName: "collateralDecimals" as const,
      },
    ]),
    query: { enabled: Boolean(collateralEntries.length) },
  });
  const collateralSymbols = useReadContracts({
    contracts: collateralEntries.flatMap((_, index) => {
      const token = collateralMetadata.data?.[index * 2]?.result as
        | `0x${string}`
        | undefined;
      return token && token !== zeroAddress
        ? [{ address: token, abi: erc20Abi, functionName: "symbol" as const }]
        : [];
    }),
    query: { enabled: Boolean(collateralMetadata.data) },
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
        A configured V1-family or V2–V7 factory is not a valid Ethereum address.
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
    collateralEntries.length > 0 &&
    (collateralMetadata.isError ||
      collateralMetadata.data?.some((result) => result.status === "failure"));
  if (v3CollateralReadFailed)
    return (
      <div className="chainNotice" role="alert">
        <p>Some V3–V7 collateral details could not be loaded from Sepolia.</p>
        <button className="add" onClick={() => collateralMetadata.refetch()}>
          Retry
        </button>
      </div>
    );
  const v3CollateralLoading =
    collateralEntries.length > 0 &&
    (collateralMetadata.isLoading ||
      !collateralMetadata.data ||
      collateralMetadata.data.length !== collateralEntries.length * 2);
  if (v3CollateralLoading)
    return <p className="chainNotice">Loading V3–V7 collateral details…</p>;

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
            version === "v7"
              ? "V7"
              : version === "v6"
                ? "V6"
                : version === "v5"
                  ? "V5"
                  : version === "v4"
                    ? "V4"
                    : version === "v3"
                      ? "V3"
                      : version === "v2"
                        ? "V2"
                        : gracePeriod === 7n * 24n * 60n * 60n
                          ? "V1.1"
                          : gracePeriod === 60n * 60n
                            ? "V1.2"
                            : "V1";
          const collateralIndex = collateralEntries.findIndex(
            (entry) => entry.address.toLowerCase() === address.toLowerCase(),
          );
          const token =
            version === "v3" ||
            version === "v4" ||
            version === "v5" ||
            version === "v6" ||
            version === "v7"
              ? (collateralMetadata.data?.[collateralIndex * 2]?.result as
                  | `0x${string}`
                  | undefined)
              : undefined;
          const decimals =
            version === "v3" ||
            version === "v4" ||
            version === "v5" ||
            version === "v6" ||
            version === "v7"
              ? Number(
                  collateralMetadata.data?.[collateralIndex * 2 + 1]?.result ??
                    18,
                )
              : 18;
          const tokenIndex = collateralEntries
            .slice(0, collateralIndex)
            .filter((_, index) => {
              const precedingToken =
                collateralMetadata.data?.[index * 2]?.result;
              return precedingToken && precedingToken !== zeroAddress;
            }).length;
          const symbol =
            token && token !== zeroAddress
              ? ((collateralSymbols.data?.[tokenIndex]?.result as
                  | string
                  | undefined) ?? "ERC-20")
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
                    ? version === "v3" ||
                      version === "v4" ||
                      version === "v5" ||
                      version === "v6" ||
                      version === "v7"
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
                    <div
                      className="chartRow resultRow cardResultRow"
                      key={name}
                    >
                      <b className="resultLabel">{name}</b>
                      <div className="bar">
                        <i
                          className={
                            name.toLowerCase() === "no" ? "noOutcome" : ""
                          }
                          style={{ width: `${probability}%` }}
                        />
                      </div>
                      <strong>{probability.toFixed(2)}%</strong>
                    </div>
                  );
                }) ?? <p>Loading outcomes…</p>}
              </div>
              <div className="meta">
                <span>
                  Trading closes
                  <strong>
                    {closeTime
                      ? formatMarketDateTime(Number(closeTime) * 1000)
                      : "—"}
                  </strong>
                </span>
                <span>
                  Resolves
                  <strong>
                    {resolutionTime
                      ? formatMarketDateTime(Number(resolutionTime) * 1000)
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
