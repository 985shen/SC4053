"use client";

import { useEffect, useMemo, useState } from "react";
import { formatEther, parseEther, type Address } from "viem";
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
import { marketAbi, v2MarketAbi, type ContractVersion } from "@/lib/contracts";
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
    versionRead.data === 2n ? "v2" : (version ?? "v1");
  const contractAbi = detectedVersion === "v2" ? v2MarketAbi : marketAbi;
  const secondaryVolume = useReadContract({
    address,
    abi: v2MarketAbi,
    functionName: "totalSecondaryVolume",
    query: { enabled: detectedVersion === "v2" },
  });
  const { address: account, chainId } = useAccount();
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
              detectedVersion === "v2"
                ? ("cancellationBasis" as const)
                : ("contributions" as const),
            args: [account] as const,
          },
          ...(detectedVersion === "v2"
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
  const investment = useMemo(() => {
    try {
      return parseEther(amount);
    } catch {
      return 0n;
    }
  }, [amount]);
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
    queryKey: ["market-bets", address, totalBets],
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
      void betHistory.refetch();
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
    detectedVersion === "v2"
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
  const isArbitrator = account?.toLowerCase() === arbitrator?.toLowerCase();
  const isCreator = account?.toLowerCase() === creator?.toLowerCase();
  const isSepolia = chainId === sepolia.id;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const boundaries = [
      closeTime,
      resolutionTime,
      resolutionTime && gracePeriod ? resolutionTime + gracePeriod : undefined,
    ]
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
  }, [closeTime, gracePeriod, now, resolutionTime]);
  const tradingClosed = closeTime ? now >= Number(closeTime) * 1000 : false;
  const resolutionReady = resolutionTime
    ? now >= Number(resolutionTime) * 1000
    : false;
  const cancellationReady =
    resolutionTime && gracePeriod
      ? now >= Number(resolutionTime + gracePeriod) * 1000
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
        ? "Awaiting resolution"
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
      | "claimCreatorRemainder",
  ) {
    if (!account || !isSepolia) return;
    if (functionName === "buy") {
      if (!quote.isSuccess || !quotedShares) return;
      const minShares = (quotedShares * 97n) / 100n;
      writeContract({
        address,
        abi: contractAbi,
        functionName,
        args: [BigInt(outcome), minShares],
        value: investment,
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
        <div className="chart">
          <p>OUTCOMES</p>
          {outcomes.map((name, index) => {
            const probability =
              Number((probabilities?.[index] ?? 0n) / 10n ** 14n) / 100;
            return (
              <div className="chartRow" key={name}>
                <span className={`dot d${index}`} />
                <b>{name}</b>
                <div className="bar">
                  <i style={{ width: `${probability}%` }} />
                </div>
                <strong>{probability}%</strong>
              </div>
            );
          })}
        </div>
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
            <b>{collateral ? formatEther(collateral) : "0"} ETH</b>
          </div>
          <div>
            <span>Trading volume</span>
            <b>{formatEther(displayedVolume)} ETH</b>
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
                  {formatEther(
                    (positions.data?.[index]?.result as bigint | undefined) ??
                      0n,
                  )}
                  {detectedVersion === "v2" && (
                    <small>
                      {" "}
                      available ·{" "}
                      {formatEther(
                        (positions.data?.[outcomes.length + 1 + index]
                          ?.result as bigint | undefined) ?? 0n,
                      )}{" "}
                      escrowed
                    </small>
                  )}
                </strong>
              </div>
            ))}
          </div>
        )}
        {detectedVersion === "v2" && closeTime && (
          <V2OrderBook
            address={address}
            outcomes={outcomes}
            closeTime={closeTime}
            tradingClosed={tradingClosed}
            publicClient={publicClient}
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
                    <b>{formatEther(args.collateral ?? 0n)} ETH</b>
                    <span>{formatEther(args.shares ?? 0n)} shares</span>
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
              <b>ETH</b>
            </div>
            <div className="quote">
              <span>
                Estimated shares
                <b>{quotedShares ? formatEther(quotedShares) : "—"}</b>
              </span>
              <span>
                Slippage protection<b>3%</b>
              </span>
            </div>
            <button
              className="primary wide"
              disabled={
                !account ||
                !isSepolia ||
                isPending ||
                investment === 0n ||
                !quote.isSuccess ||
                !quotedShares
              }
              onClick={() => transact("buy")}
            >
              {quote.isLoading ? "Loading quote…" : "Buy shares"}
            </button>
          </>
        )}
        {status === 0 && isArbitrator && resolutionReady && (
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
        {status === 0 && resolutionReady && !cancellationReady && (
          <p className="fine">
            Awaiting arbitrator resolution. Cancellation becomes available after
            the on-chain grace period.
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
              quote.refetch();
              positions.refetch();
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
