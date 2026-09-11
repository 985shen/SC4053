"use client";

import { useEffect, useMemo, useState } from "react";
import {
  formatUnits,
  parseEther,
  parseUnits,
  zeroAddress,
  type Address,
} from "viem";
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useReadContracts,
  useWaitForTransactionReceipt,
  useWatchContractEvent,
  useWriteContract,
} from "wagmi";
import { useQuery } from "@tanstack/react-query";
import { sepolia } from "wagmi/chains";
import {
  erc20Abi,
  marketAbi,
  v2MarketAbi,
  v3MarketAbi,
  v4MarketAbi,
  v5MarketAbi,
  v6MarketAbi,
  v7MarketAbi,
  reputationRegistryAbi,
  reputationRegistryV5Abi,
  type ContractVersion,
} from "@/lib/contracts";
import { V5ResolutionVoting } from "@/components/v5-resolution-voting";
import { V2OrderBook } from "@/components/v2-order-book";
import { scanEventLogsInChunks } from "@/lib/event-logs";

export function OnchainMarketDetail({
  address,
  version,
}: {
  address: Address;
  version?: ContractVersion;
}) {
  const versionRead = useReadContract({
    address,
    abi: v2MarketAbi,
    functionName: "VERSION",
    query: { enabled: true, retry: 2 },
  });
  const detectedVersion: ContractVersion =
    versionRead.data === 7n
      ? "v7"
      : versionRead.data === 6n
        ? "v6"
        : versionRead.data === 5n
          ? "v5"
          : versionRead.data === 4n
            ? "v4"
            : versionRead.data === 3n
              ? "v3"
              : versionRead.data === 2n
                ? "v2"
                : (version ?? "v1");
  const contractAbi =
    detectedVersion === "v7"
      ? v7MarketAbi
      : detectedVersion === "v6"
        ? v6MarketAbi
        : detectedVersion === "v5"
          ? v5MarketAbi
          : detectedVersion === "v4"
            ? v4MarketAbi
            : detectedVersion === "v3"
              ? v3MarketAbi
              : detectedVersion === "v2"
                ? v2MarketAbi
                : marketAbi;
  const { address: account, chainId } = useAccount();
  const collateralMetadata = useReadContracts({
    contracts:
      detectedVersion === "v3" ||
      detectedVersion === "v4" ||
      detectedVersion === "v5" ||
      detectedVersion === "v6" ||
      detectedVersion === "v7"
        ? [
            {
              address,
              abi: contractAbi,
              functionName: "collateralToken" as const,
            },
            {
              address,
              abi: contractAbi,
              functionName: "collateralDecimals" as const,
            },
          ]
        : [],
    query: {
      enabled:
        detectedVersion === "v3" ||
        detectedVersion === "v4" ||
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7",
    },
  });
  const collateralMetadataFailed =
    (detectedVersion === "v3" ||
      detectedVersion === "v4" ||
      detectedVersion === "v5" ||
      detectedVersion === "v6" ||
      detectedVersion === "v7") &&
    (collateralMetadata.isError ||
      collateralMetadata.data?.some((result) => result.status === "failure"));
  const collateralMetadataLoading =
    (detectedVersion === "v3" ||
      detectedVersion === "v4" ||
      detectedVersion === "v5" ||
      detectedVersion === "v6" ||
      detectedVersion === "v7") &&
    (collateralMetadata.isLoading || !collateralMetadata.data);
  const collateralToken =
    detectedVersion === "v3" ||
    detectedVersion === "v4" ||
    detectedVersion === "v5" ||
    detectedVersion === "v6" ||
    detectedVersion === "v7"
      ? ((collateralMetadata.data?.[0]?.result as Address | undefined) ??
        zeroAddress)
      : zeroAddress;
  const rawCollateralDecimals = collateralMetadata.data?.[1]?.result;
  const collateralDecimals =
    (detectedVersion === "v3" ||
      detectedVersion === "v4" ||
      detectedVersion === "v5" ||
      detectedVersion === "v6" ||
      detectedVersion === "v7") &&
    (typeof rawCollateralDecimals === "bigint" ||
      typeof rawCollateralDecimals === "number")
      ? Number(rawCollateralDecimals)
      : 18;
  const tokenSymbol = useReadContract({
    address: collateralToken === zeroAddress ? undefined : collateralToken,
    abi: erc20Abi,
    functionName: "symbol",
    query: { enabled: collateralToken !== zeroAddress },
  });
  const collateralSymbol =
    collateralToken === zeroAddress
      ? "ETH"
      : ((tokenSymbol.data as string | undefined) ?? "ERC-20");
  const tokenAllowance = useReadContract({
    address: collateralToken === zeroAddress ? undefined : collateralToken,
    abi: erc20Abi,
    functionName: "allowance",
    args: account ? [account, address] : undefined,
    query: { enabled: Boolean(account && collateralToken !== zeroAddress) },
  });
  const tokenAllowanceRequired = Boolean(
    account &&
      (detectedVersion === "v3" ||
        detectedVersion === "v4" ||
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7") &&
      collateralToken !== zeroAddress,
  );
  const tokenAllowanceFailed = tokenAllowanceRequired && tokenAllowance.isError;
  const tokenAllowanceLoading =
    tokenAllowanceRequired &&
    !tokenAllowanceFailed &&
    (tokenAllowance.isLoading || tokenAllowance.data === undefined);
  const tokenAllowanceUnavailable =
    tokenAllowanceFailed || tokenAllowanceLoading;
  const secondaryVolume = useReadContract({
    address,
    abi: v2MarketAbi,
    functionName: "totalSecondaryVolume",
    query: {
      enabled:
        detectedVersion === "v2" ||
        detectedVersion === "v3" ||
        detectedVersion === "v4" ||
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7",
    },
  });
  const votingCancellationTime = useReadContract({
    address,
    abi: v5MarketAbi,
    functionName: "cancellationEligibleAt",
    query: {
      enabled:
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7",
      refetchInterval: 5_000,
    },
  });
  const topicRead = useReadContract({
    address,
    abi: v4MarketAbi,
    functionName: "topicId",
    query: {
      enabled:
        detectedVersion === "v4" ||
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7",
    },
  });
  const registryRead = useReadContract({
    address,
    abi: v4MarketAbi,
    functionName: "reputationRegistry",
    query: {
      enabled:
        detectedVersion === "v4" ||
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7",
    },
  });
  const weightedProbabilitiesRead = useReadContract({
    address,
    abi: v4MarketAbi,
    functionName: "reputationWeightedProbabilities",
    query: {
      enabled:
        detectedVersion === "v4" ||
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7",
    },
  });
  const finalizedRead = useReadContract({
    address,
    abi: v4MarketAbi,
    functionName: "reputationFinalized",
    args: account ? [account] : undefined,
    query: {
      enabled:
        (detectedVersion === "v4" ||
          detectedVersion === "v5" ||
          detectedVersion === "v6" ||
          detectedVersion === "v7") &&
        Boolean(account),
    },
  });
  const topicId = topicRead.data;
  const reputationRegistry = registryRead.data;
  const weightedProbabilities = weightedProbabilitiesRead.data;
  const topicDetails = useReadContract({
    address: reputationRegistry,
    abi: reputationRegistryAbi,
    functionName: "topics",
    args: topicId ? [topicId] : undefined,
    query: { enabled: Boolean(topicId && reputationRegistry) },
  });
  const effectiveScoreRead = useReadContract({
    address: reputationRegistry,
    abi: reputationRegistryAbi,
    functionName: "effectiveScore",
    args: account && topicId ? [account, topicId] : undefined,
    query: { enabled: Boolean(account && topicId && reputationRegistry) },
  });
  const reputationRead = useReadContract({
    address: reputationRegistry,
    abi:
      detectedVersion === "v5" ||
      detectedVersion === "v6" ||
      detectedVersion === "v7"
        ? reputationRegistryV5Abi
        : reputationRegistryAbi,
    functionName:
      detectedVersion === "v5" ||
      detectedVersion === "v6" ||
      detectedVersion === "v7"
        ? "reputationOf"
        : "reputations",
    args: account && topicId ? [account, topicId] : undefined,
    query: { enabled: Boolean(account && topicId && reputationRegistry) },
  });
  const topic = topicDetails.data;
  const effectiveScore = effectiveScoreRead.data;
  const reputation = reputationRead.data;
  const reputationMetadataFailed =
    topicRead.isError || registryRead.isError || topicDetails.isError;
  const reputationMetadataLoading =
    !reputationMetadataFailed &&
    (topicRead.isLoading ||
      registryRead.isLoading ||
      !topicId ||
      !reputationRegistry ||
      topicDetails.isLoading ||
      !topic);
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const [outcome, setOutcome] = useState(0);
  const [amount, setAmount] = useState("0.01");
  const market = useReadContracts({
    contracts: [
      { address, abi: contractAbi, functionName: "question" },
      { address, abi: contractAbi, functionName: "description" },
      { address, abi: contractAbi, functionName: "outcomes" },
      { address, abi: contractAbi, functionName: "closeTime" },
      { address, abi: contractAbi, functionName: "resolutionTime" },
      { address, abi: contractAbi, functionName: "arbitrator" },
      { address, abi: contractAbi, functionName: "creator" },
      { address, abi: contractAbi, functionName: "status" },
      { address, abi: contractAbi, functionName: "winningOutcome" },
      { address, abi: contractAbi, functionName: "creatorClaimed" },
      { address, abi: contractAbi, functionName: "GRACE_PERIOD" },
      { address, abi: contractAbi, functionName: "totalCollateral" },
      { address, abi: contractAbi, functionName: "totalVolume" },
      { address, abi: contractAbi, functionName: "totalBets" },
      { address, abi: contractAbi, functionName: "probabilities" },
    ],
  });
  const { data, refetch } = market;
  const outcomes = (data?.[2]?.result as string[] | undefined) ?? [];
  const positions = useReadContracts({
    contracts: account
      ? [
          ...outcomes.map((_, index) => ({
            address,
            abi: contractAbi,
            functionName: "shares" as const,
            args: [account, BigInt(index)] as const,
          })),
          {
            address,
            abi: contractAbi,
            functionName:
              detectedVersion === "v2" ||
              detectedVersion === "v3" ||
              detectedVersion === "v4" ||
              detectedVersion === "v5" ||
              detectedVersion === "v6" ||
              detectedVersion === "v7"
                ? ("cancellationBasis" as const)
                : ("contributions" as const),
            args: [account] as const,
          },
          ...(detectedVersion === "v2" ||
          detectedVersion === "v3" ||
          detectedVersion === "v4" ||
          detectedVersion === "v5" ||
          detectedVersion === "v6" ||
          detectedVersion === "v7"
            ? outcomes.map((_, index) => ({
                address,
                abi: v2MarketAbi,
                functionName: "escrowedShares" as const,
                args: [account, BigInt(index)] as const,
              }))
            : []),
        ]
      : [],
    query: { enabled: Boolean(account && outcomes.length) },
  });
  const signalBasis = useReadContracts({
    contracts:
      account &&
      (detectedVersion === "v4" ||
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7")
        ? outcomes.map((_, index) => ({
            address,
            abi: v4MarketAbi,
            functionName: "signalBasis" as const,
            args: [account, BigInt(index)] as const,
          }))
        : [],
    query: {
      enabled: Boolean(
        account &&
          (detectedVersion === "v4" ||
            detectedVersion === "v5" ||
            detectedVersion === "v6" ||
            detectedVersion === "v7") &&
          outcomes.length,
      ),
    },
  });
  const totalSignalBasis = (signalBasis.data ?? []).reduce(
    (total, result) =>
      total +
      (result.status === "success" && typeof result.result === "bigint"
        ? result.result
        : 0n),
    0n,
  );
  const investment = useMemo(() => {
    try {
      return detectedVersion === "v3" ||
        detectedVersion === "v4" ||
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7"
        ? parseUnits(amount, collateralDecimals)
        : parseEther(amount);
    } catch {
      return 0n;
    }
  }, [amount, collateralDecimals, detectedVersion]);
  const quote = useReadContracts({
    contracts: [
      {
        address,
        abi: contractAbi,
        functionName: "quote",
        args: [BigInt(outcome), investment],
      },
    ],
    query: { enabled: investment > 0n },
  });
  const { data: hash, error, isPending, writeContract } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });
  const totalBets = data?.[13]?.result as bigint | undefined;
  const betHistory = useQuery({
    queryKey: ["market-bets", address, totalBets?.toString()],
    queryFn: async () => {
      if (totalBets === 0n) return [];
      const latestBlock = await publicClient!.getBlockNumber();
      return scanEventLogsInChunks({
        latestBlock,
        totalEvents: totalBets!,
        getLogs: ({ fromBlock, toBlock }) =>
          publicClient!.getContractEvents({
            address,
            abi: contractAbi,
            eventName: "SharesBought",
            fromBlock,
            toBlock,
          }),
      });
    },
    enabled: Boolean(publicClient && totalBets !== undefined),
  });
  useWatchContractEvent({
    address,
    abi: contractAbi,
    onLogs: () => {
      void refetch();
      void secondaryVolume.refetch();
      void positions.refetch();
      void signalBasis.refetch();
      void weightedProbabilitiesRead.refetch();
      void finalizedRead.refetch();
      void effectiveScoreRead.refetch();
      void reputationRead.refetch();
      void betHistory.refetch();
    },
  });
  useWatchContractEvent({
    address: reputationRegistry,
    abi: reputationRegistryAbi,
    eventName: "ReputationUpdated",
    args: account && topicId ? { account, topicId } : undefined,
    enabled: Boolean(
      (detectedVersion === "v4" ||
        detectedVersion === "v5" ||
        detectedVersion === "v6" ||
        detectedVersion === "v7") &&
        account &&
        topicId &&
        reputationRegistry,
    ),
    onLogs: () => {
      void effectiveScoreRead.refetch();
      void reputationRead.refetch();
    },
  });

  const question = data?.[0]?.result as string | undefined;
  const description = data?.[1]?.result as string | undefined;
  const closeTime = data?.[3]?.result as bigint | undefined;
  const resolutionTime = data?.[4]?.result as bigint | undefined;
  const arbitrator = data?.[5]?.result as Address | undefined;
  const creator = data?.[6]?.result as Address | undefined;
  const status = Number(data?.[7]?.result ?? 0);
  const winningOutcome = Number(data?.[8]?.result ?? 0);
  const creatorClaimed = Boolean(data?.[9]?.result);
  const gracePeriod = data?.[10]?.result as bigint | undefined;
  const versionLabel =
    detectedVersion === "v7"
      ? "V7"
      : detectedVersion === "v6"
        ? "V6"
        : detectedVersion === "v5"
          ? "V5"
          : detectedVersion === "v4"
            ? "V4"
            : detectedVersion === "v3"
              ? "V3"
              : detectedVersion === "v2"
                ? "V2"
                : gracePeriod === 7n * 24n * 60n * 60n
                  ? "V1.1"
                  : gracePeriod === 60n * 60n
                    ? "V1.2"
                    : "V1";
  const collateral = data?.[11]?.result as bigint | undefined;
  const volume = data?.[12]?.result as bigint | undefined;
  const displayedVolume =
    (volume ?? 0n) + ((secondaryVolume.data as bigint | undefined) ?? 0n);
  const probabilities = data?.[14]?.result as bigint[] | undefined;
  const quotedShares = quote.data?.[0]?.result as bigint | undefined;
  const needsApproval =
    tokenAllowanceRequired &&
    !tokenAllowanceUnavailable &&
    (tokenAllowance.data as bigint) < investment;
  const isArbitrator = account?.toLowerCase() === arbitrator?.toLowerCase();
  const isCreator = account?.toLowerCase() === creator?.toLowerCase();
  const isSepolia = chainId === sepolia.id;
  const [now, setNow] = useState(() => Date.now());
  const cancellationTime =
    detectedVersion === "v5" ||
    detectedVersion === "v6" ||
    detectedVersion === "v7"
      ? votingCancellationTime.data
      : resolutionTime && gracePeriod
        ? resolutionTime + gracePeriod
        : undefined;
  useEffect(() => {
    const boundaries = [closeTime, resolutionTime, cancellationTime]
      .filter((boundary): boundary is bigint => boundary !== undefined)
      .map((boundary) => Number(boundary) * 1000)
      .filter((boundary) => boundary > now);
    if (!boundaries.length) return;

    const nextBoundary = Math.min(...boundaries);
    const maximumDelay = 2_147_483_647;
    const timeout = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(nextBoundary - now + 50, maximumDelay),
    );
    return () => window.clearTimeout(timeout);
  }, [cancellationTime, closeTime, now, resolutionTime]);
  const tradingClosed = closeTime ? now >= Number(closeTime) * 1000 : false;
  const resolutionReady = resolutionTime
    ? now >= Number(resolutionTime) * 1000
    : false;
  const cancellationReady = cancellationTime
    ? now >= Number(cancellationTime) * 1000
    : false;
  const winningShares =
    ((positions.data?.[winningOutcome]?.result as bigint | undefined) ?? 0n) +
    ((positions.data?.[outcomes.length + 1 + winningOutcome]?.result as
      | bigint
      | undefined) ?? 0n);
  const contribution =
    (positions.data?.[outcomes.length]?.result as bigint | undefined) ?? 0n;
  const participantClaimable =
    account &&
    ((status === 1 && winningShares > 0n) ||
      (status === 2 && contribution > 0n));
  const creatorClaimable = status !== 0 && isCreator && !creatorClaimed;
  const statusLabel =
    status === 0
      ? tradingClosed
        ? detectedVersion === "v5" ||
          detectedVersion === "v6" ||
          detectedVersion === "v7"
          ? "Resolution voting"
          : "Awaiting resolution"
        : "Open"
      : status === 1
        ? "Resolved"
        : "Cancelled";

  function transact(
    functionName:
      | "buy"
      | "resolve"
      | "cancel"
      | "claim"
      | "claimCreatorRemainder"
      | "finalizeReputation",
  ) {
    if (!account || !isSepolia) return;
    if (functionName === "buy") {
      if (!quote.isSuccess || !quotedShares) return;
      const minShares = (quotedShares * 97n) / 100n;
      writeContract(
        (detectedVersion === "v3" ||
          detectedVersion === "v4" ||
          detectedVersion === "v5" ||
          detectedVersion === "v6" ||
          detectedVersion === "v7") &&
          collateralToken !== zeroAddress
          ? {
              address,
              abi: contractAbi,
              functionName: "buyToken",
              args: [BigInt(outcome), investment, minShares],
              chainId: sepolia.id,
            }
          : {
              address,
              abi: contractAbi,
              functionName,
              args: [BigInt(outcome), minShares],
              value: investment,
              chainId: sepolia.id,
            },
      );
    } else if (functionName === "finalizeReputation") {
      writeContract({
        address,
        abi: v4MarketAbi,
        functionName,
        args: [account],
        chainId: sepolia.id,
      });
    } else if (functionName === "resolve") {
      writeContract({
        address,
        abi: contractAbi,
        functionName,
        args: [BigInt(outcome)],
        chainId: sepolia.id,
      });
    } else {
      writeContract({
        address,
        abi: contractAbi,
        functionName,
        chainId: sepolia.id,
      });
    }
  }

  const marketReadFailed =
    market.isError || data?.some((result) => result.status === "failure");
  if (marketReadFailed)
    return (
      <div className="chainNotice" role="alert">
        <p>Unable to load this market from Sepolia.</p>
        <button className="add" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  if (collateralMetadataFailed)
    return (
      <div className="chainNotice" role="alert">
        <p>Unable to load this market&apos;s collateral from Sepolia.</p>
        <button className="add" onClick={() => collateralMetadata.refetch()}>
          Retry
        </button>
      </div>
    );
  if (collateralMetadataLoading)
    return <p className="chainNotice">Loading market collateral…</p>;
  if (market.isLoading || !question)
    return <p className="chainNotice">Loading market from Sepolia…</p>;
  return (
    <div className="detail">
      <section>
        <span className={`badge ${status === 0 ? "live" : ""}`}>
          {versionLabel} · {statusLabel}
        </span>
        <h1>{question}</h1>
        <p className="lead">{description}</p>
        {status === 1 && outcomes[winningOutcome] && (
          <p className="chainNotice">
            Winning outcome: <b>{outcomes[winningOutcome]}</b>
          </p>
        )}
        <div className="chart" aria-label="Market outcome probabilities">
          <p>OUTCOMES</p>
          {outcomes.map((name, index) => {
            const probability =
              Number((probabilities?.[index] ?? 0n) / 10n ** 14n) / 100;
            return (
              <div className="chartRow resultRow" key={name}>
                <b className="resultLabel">
                  <span className={`dot d${index}`} />
                  {name}
                </b>
                <div className="bar">
                  <i
                    className={name.toLowerCase() === "no" ? "noOutcome" : ""}
                    style={{ width: `${probability}%` }}
                  />
                </div>
                <strong>{probability}%</strong>
              </div>
            );
          })}
        </div>
        {(detectedVersion === "v4" ||
          detectedVersion === "v5" ||
          detectedVersion === "v6" ||
          detectedVersion === "v7") && (
          <div
            className="chart"
            aria-label="Reputation-weighted forecast signal"
          >
            <p>
              REPUTATION-WEIGHTED FORECAST ·{" "}
              {topic?.[1] ??
                (reputationMetadataFailed
                  ? "Topic unavailable"
                  : "Loading topic…")}
            </p>
            <p className="fine">
              This topic-specific signal is separate from the collateral-derived
              market price and never changes the payout per winning share.
              {(detectedVersion === "v5" ||
                detectedVersion === "v6" ||
                detectedVersion === "v7") &&
                " The separate resolution vote determines which outcome wins."}
            </p>
            {reputationMetadataLoading && (
              <p className="fine">Loading topic metadata…</p>
            )}
            {reputationMetadataFailed && (
              <div className="formMessage error" role="alert">
                <p>Unable to load this market&apos;s topic metadata.</p>
                <button
                  className="add"
                  onClick={() => {
                    void topicRead.refetch();
                    void registryRead.refetch();
                    void topicDetails.refetch();
                  }}
                >
                  Retry topic metadata
                </button>
              </div>
            )}
            {!weightedProbabilities && !weightedProbabilitiesRead.isError && (
              <p className="fine">Loading reputation-weighted forecast…</p>
            )}
            {weightedProbabilitiesRead.isError && (
              <div className="formMessage error" role="alert">
                <p>Unable to load the reputation-weighted forecast.</p>
                <button
                  className="add"
                  onClick={() => weightedProbabilitiesRead.refetch()}
                >
                  Retry forecast
                </button>
              </div>
            )}
            {weightedProbabilities &&
              outcomes.map((name, index) => {
                const probability =
                  Number(weightedProbabilities[index] / 10n ** 14n) / 100;
                return (
                  <div className="chartRow resultRow" key={name}>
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
              })}
            {account && !reputationMetadataFailed && (
              <>
                <div className="info">
                  <div>
                    <span>Your topic score</span>
                    <b>
                      {effectiveScore !== undefined
                        ? `${Number(effectiveScore) / 1e16}%`
                        : effectiveScoreRead.isError
                          ? "Unavailable"
                          : "Loading…"}
                    </b>
                  </div>
                  <div>
                    <span>Resolved forecasts</span>
                    <b>
                      {reputation
                        ? `${reputation[2]} ${
                            Number(reputation[2]) >= 5
                              ? "· established"
                              : "· developing"
                          }`
                        : reputationRead.isError
                          ? "Unavailable"
                          : "Loading…"}
                    </b>
                  </div>
                </div>
                {effectiveScoreRead.isError && (
                  <div className="formMessage error" role="alert">
                    <p>Unable to load your topic reputation score.</p>
                    <button
                      className="add"
                      onClick={() => effectiveScoreRead.refetch()}
                    >
                      Retry score
                    </button>
                  </div>
                )}
                {reputationRead.isError && (
                  <div className="formMessage error" role="alert">
                    <p>Unable to load your reputation history.</p>
                    <button
                      className="add"
                      onClick={() => reputationRead.refetch()}
                    >
                      Retry reputation history
                    </button>
                  </div>
                )}
                {finalizedRead.isError && (
                  <div className="formMessage error" role="alert">
                    <p>Unable to verify your reputation finalization status.</p>
                    <button
                      className="add"
                      onClick={() => finalizedRead.refetch()}
                    >
                      Retry finalization status
                    </button>
                  </div>
                )}
              </>
            )}
            {account &&
              status === 1 &&
              finalizedRead.isSuccess &&
              finalizedRead.data === false &&
              totalSignalBasis > 0n &&
              account.toLowerCase() !== creator?.toLowerCase() &&
              account.toLowerCase() !== arbitrator?.toLowerCase() && (
                <button
                  className="add"
                  disabled={!isSepolia || isPending}
                  onClick={() => transact("finalizeReputation")}
                >
                  Finalize my topic reputation
                </button>
              )}
          </div>
        )}
        {(detectedVersion === "v5" ||
          detectedVersion === "v6" ||
          detectedVersion === "v7") &&
          resolutionTime && (
            <V5ResolutionVoting
              address={address}
              outcomes={outcomes}
              resolutionTime={resolutionTime}
              status={status}
              arbitrator={arbitrator}
              version={detectedVersion}
            />
          )}
        <div className="info">
          <div>
            <span>Trading closes</span>
            <b>
              {closeTime
                ? new Date(Number(closeTime) * 1000).toLocaleString()
                : "—"}
            </b>
          </div>
          <div>
            <span>Resolution date</span>
            <b>
              {resolutionTime
                ? new Date(Number(resolutionTime) * 1000).toLocaleString()
                : "—"}
            </b>
          </div>
          <div>
            <span>Creator</span>
            <b>{creator}</b>
          </div>
          <div>
            <span>Arbitrator</span>
            <b>{arbitrator}</b>
          </div>
          <div>
            <span>Total collateral</span>
            <b>
              {collateral ? formatUnits(collateral, collateralDecimals) : "0"}{" "}
              {collateralSymbol}
            </b>
          </div>
          <div>
            <span>Trading volume</span>
            <b>
              {formatUnits(displayedVolume, collateralDecimals)}{" "}
              {collateralSymbol}
            </b>
          </div>
          <div>
            <span>Total bets</span>
            <b>{totalBets?.toString() ?? "0"}</b>
          </div>
        </div>
        {account && (
          <div className="chart">
            <p>YOUR SHARES</p>
            {outcomes.map((name, index) => (
              <div className="chartRow" key={name}>
                <span className={`dot d${index}`} />
                <b>{name}</b>
                <strong>
                  {formatUnits(
                    (positions.data?.[index]?.result as bigint | undefined) ??
                      0n,
                    collateralDecimals,
                  )}
                  {(detectedVersion === "v2" ||
                    detectedVersion === "v3" ||
                    detectedVersion === "v4" ||
                    detectedVersion === "v5" ||
                    detectedVersion === "v6" ||
                    detectedVersion === "v7") && (
                    <small>
                      {" "}
                      available ·{" "}
                      {formatUnits(
                        (positions.data?.[outcomes.length + 1 + index]
                          ?.result as bigint | undefined) ?? 0n,
                        collateralDecimals,
                      )}{" "}
                      escrowed
                    </small>
                  )}
                </strong>
              </div>
            ))}
          </div>
        )}
        {(detectedVersion === "v2" ||
          detectedVersion === "v3" ||
          detectedVersion === "v4" ||
          detectedVersion === "v5" ||
          detectedVersion === "v6" ||
          detectedVersion === "v7") &&
          closeTime && (
            <V2OrderBook
              address={address}
              outcomes={outcomes}
              closeTime={closeTime}
              tradingClosed={tradingClosed}
              publicClient={publicClient}
              version={detectedVersion}
              collateralToken={collateralToken}
              collateralDecimals={collateralDecimals}
              collateralSymbol={collateralSymbol}
            />
          )}
        <div className="chart betHistory">
          <p>MARKET BET HISTORY</p>
          {betHistory.isLoading && (
            <p className="fine">Loading on-chain bets…</p>
          )}
          {betHistory.isError && (
            <div className="formMessage error" role="alert">
              <p>Unable to load the market&apos;s bet events from Sepolia.</p>
              <button className="add" onClick={() => betHistory.refetch()}>
                Retry bet history
              </button>
            </div>
          )}
          {betHistory.isSuccess && !betHistory.data.length && (
            <p className="fine">No bets have been placed yet.</p>
          )}
          {betHistory.data
            ?.slice()
            .reverse()
            .map((bet) => {
              const args = bet.args;
              return (
                <article
                  className="betRow"
                  key={`${bet.transactionHash}-${bet.logIndex}`}
                >
                  <div>
                    <b>
                      {outcomes[Number(args.outcome)] ??
                        `Outcome ${args.outcome}`}
                    </b>
                    <span title={args.buyer}>{args.buyer}</span>
                  </div>
                  <div>
                    <b>
                      {formatUnits(args.collateral ?? 0n, collateralDecimals)}{" "}
                      {collateralSymbol}
                    </b>
                    <span>
                      {formatUnits(args.shares ?? 0n, collateralDecimals)}{" "}
                      shares
                    </span>
                  </div>
                  <a
                    href={`https://sepolia.etherscan.io/tx/${bet.transactionHash}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View transaction
                  </a>
                </article>
              );
            })}
        </div>
      </section>
      <aside className="trade">
        <h2>{status === 0 ? "Buy outcome shares" : "Market settlement"}</h2>
        {account && !isSepolia && (
          <p className="formMessage error" role="alert">
            Switch your wallet to Sepolia before submitting a transaction.
          </p>
        )}
        <label>Choose an outcome</label>
        <div className="choice">
          {outcomes.map((name, index) => (
            <button
              className={outcome === index ? "selected" : ""}
              onClick={() => setOutcome(index)}
              key={name}
            >
              {name}
            </button>
          ))}
        </div>
        {status === 0 && !tradingClosed && (
          <>
            <label htmlFor="amount">Amount</label>
            <div className="amount">
              <input
                id="amount"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
              <b>{collateralSymbol}</b>
            </div>
            <div className="quote">
              <span>
                Estimated shares
                <b>
                  {quotedShares
                    ? formatUnits(quotedShares, collateralDecimals)
                    : "—"}
                </b>
              </span>
              <span>
                Slippage protection<b>3%</b>
              </span>
            </div>
            {tokenAllowanceLoading && (
              <p className="formMessage">Loading token allowance…</p>
            )}
            {tokenAllowanceFailed && (
              <div className="formMessage error" role="alert">
                <p>Unable to load your token allowance.</p>
                <button
                  className="add"
                  onClick={() => tokenAllowance.refetch()}
                >
                  Retry allowance
                </button>
              </div>
            )}
            {needsApproval && (
              <button
                className="secondary wide"
                disabled={
                  !account || !isSepolia || isPending || investment === 0n
                }
                onClick={() =>
                  writeContract({
                    address: collateralToken,
                    abi: erc20Abi,
                    functionName: "approve",
                    args: [address, investment],
                    chainId: sepolia.id,
                  })
                }
              >
                Approve {collateralSymbol}
              </button>
            )}
            <button
              className="primary wide"
              disabled={
                !account ||
                !isSepolia ||
                isPending ||
                investment === 0n ||
                !quote.isSuccess ||
                !quotedShares ||
                needsApproval ||
                tokenAllowanceUnavailable
              }
              onClick={() => transact("buy")}
            >
              {quote.isLoading ? "Loading quote…" : "Buy shares"}
            </button>
          </>
        )}
        {detectedVersion !== "v5" &&
          detectedVersion !== "v6" &&
          detectedVersion !== "v7" &&
          status === 0 &&
          isArbitrator &&
          resolutionReady && (
            <button
              className="secondary wide"
              disabled={!isSepolia || isPending}
              onClick={() => transact("resolve")}
            >
              Resolve selected outcome
            </button>
          )}
        {status === 0 && cancellationReady && (
          <button
            className="secondary wide"
            disabled={!account || !isSepolia || isPending}
            onClick={() => transact("cancel")}
          >
            Cancel unresolved market
          </button>
        )}
        {detectedVersion !== "v5" &&
          detectedVersion !== "v6" &&
          detectedVersion !== "v7" &&
          status === 0 &&
          resolutionReady &&
          !cancellationReady && (
            <p className="fine">
              Awaiting arbitrator resolution. Cancellation becomes available
              after the on-chain grace period.
            </p>
          )}
        {status !== 0 && (
          <>
            {participantClaimable && (
              <button
                className="primary wide"
                disabled={!isSepolia || isPending}
                onClick={() => transact("claim")}
              >
                {status === 1 ? "Claim winning payout" : "Claim refund"}
              </button>
            )}
            {creatorClaimable && (
              <button
                className="secondary wide"
                disabled={!isSepolia || isPending}
                onClick={() => transact("claimCreatorRemainder")}
              >
                Claim creator liquidity remainder
              </button>
            )}
            {account && !participantClaimable && !creatorClaimable && (
              <p className="fine">
                No settlement funds are available for this wallet.
              </p>
            )}
          </>
        )}
        {hash && (
          <p className="fine">
            <a
              href={`https://sepolia.etherscan.io/tx/${hash}`}
              target="_blank"
              rel="noreferrer"
            >
              View transaction on Etherscan
            </a>
          </p>
        )}
        {receipt.isSuccess && (
          <button
            className="add wide"
            onClick={() => {
              refetch();
              tokenAllowance.refetch();
              quote.refetch();
              positions.refetch();
              signalBasis.refetch();
              weightedProbabilitiesRead.refetch();
              finalizedRead.refetch();
              effectiveScoreRead.refetch();
              reputationRead.refetch();
              betHistory.refetch();
            }}
          >
            Transaction confirmed · refresh data
          </button>
        )}
        {error && <p className="formMessage error">{error.message}</p>}
      </aside>
    </div>
  );
}
