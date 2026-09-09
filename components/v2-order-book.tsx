"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  formatUnits,
  parseUnits,
  zeroAddress,
  type Address,
  type PublicClient,
} from "viem";
import {
  useAccount,
  useReadContract,
  useReadContracts,
  useWaitForTransactionReceipt,
  useWatchContractEvent,
  useWriteContract,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { scanEventLogsInChunks } from "@/lib/event-logs";
import {
  erc20Abi,
  v2MarketAbi,
  v3MarketAbi,
  v4MarketAbi,
  v5MarketAbi,
  v6MarketAbi,
  v7MarketAbi,
} from "@/lib/contracts";
import {
  applyOrderLifecycleUpdates,
  formatLocalDateTime,
  hasLifecycleCounterRollback,
  orderIdsToRefresh,
  parsePricePercentage,
  quoteOrderPayment,
  validateOrderExpiry,
} from "@/lib/order-book";

type Order = {
  id: bigint;
  seller: Address;
  expiry: bigint;
  outcome: number;
  sharesRemaining: bigint;
  priceWad: bigint;
};

export function V2OrderBook({
  address,
  outcomes,
  closeTime,
  tradingClosed,
  publicClient,
  version = "v2",
  collateralToken = zeroAddress,
  collateralDecimals = 18,
  collateralSymbol = "ETH",
}: {
  address: Address;
  outcomes: string[];
  closeTime: bigint;
  tradingClosed: boolean;
  publicClient?: PublicClient;
  version?: "v2" | "v3" | "v4" | "v5" | "v6" | "v7";
  collateralToken?: Address;
  collateralDecimals?: number;
  collateralSymbol?: string;
}) {
  const { address: account, chainId } = useAccount();
  const queryClient = useQueryClient();
  const [selectedOutcome, setSelectedOutcome] = useState(0);
  const [fillAmounts, setFillAmounts] = useState<Record<string, string>>({});
  const [orderError, setOrderError] = useState<string>();
  const { data: hash, error, isPending, writeContract } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });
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
              : v2MarketAbi;
  const tokenAllowance = useReadContract({
    address: collateralToken === zeroAddress ? undefined : collateralToken,
    abi: erc20Abi,
    functionName: "allowance",
    args: account ? [account, address] : undefined,
    query: { enabled: Boolean(account && collateralToken !== zeroAddress) },
  });
  const state = useReadContracts({
    contracts: [
      { address, abi: v2MarketAbi, functionName: "nextOrderId" },
      { address, abi: v2MarketAbi, functionName: "totalSecondaryTrades" },
      { address, abi: v2MarketAbi, functionName: "totalOrderCancellations" },
      { address, abi: v2MarketAbi, functionName: "totalOrderRecoveries" },
    ],
    query: { refetchInterval: 15_000 },
  });
  const proceedsState = useReadContracts({
    contracts: account
      ? [
          {
            address,
            abi: v2MarketAbi,
            functionName: "claimableProceeds" as const,
            args: [account] as const,
          },
        ]
      : [],
    query: { enabled: Boolean(account) },
  });
  const nextOrderId = (state.data?.[0]?.result as bigint | undefined) ?? 1n;
  const totalFills = (state.data?.[1]?.result as bigint | undefined) ?? 0n;
  const totalCancellations =
    (state.data?.[2]?.result as bigint | undefined) ?? 0n;
  const totalRecoveries = (state.data?.[3]?.result as bigint | undefined) ?? 0n;
  const proceeds =
    (proceedsState.data?.[0]?.result as bigint | undefined) ?? 0n;
  const lastLifecycleCounts = useRef<
    [fills: bigint, cancellations: bigint, recoveries: bigint] | undefined
  >(undefined);
  const orders = useQuery({
    queryKey: ["v2-orders", address],
    queryFn: async () => {
      const cached =
        queryClient.getQueryData<Order[]>(["v2-orders", address]) ?? [];
      const currentLifecycleCounts = [
        totalFills,
        totalCancellations,
        totalRecoveries,
      ] as const;
      const previousLifecycleCounts = lastLifecycleCounts.current;
      const lifecycleChanged =
        cached.length > 0 &&
        (previousLifecycleCounts === undefined ||
          currentLifecycleCounts.some(
            (count, index) => count !== previousLifecycleCounts[index],
          ));
      const lifecycleRolledBack =
        previousLifecycleCounts !== undefined &&
        hasLifecycleCounterRollback(
          previousLifecycleCounts,
          currentLifecycleCounts,
        );
      const loaded = await loadOrders(
        publicClient!,
        address,
        nextOrderId,
        totalFills,
        totalCancellations,
        totalRecoveries,
        closeTime,
        cached,
        lifecycleChanged,
        lifecycleRolledBack,
      );
      lastLifecycleCounts.current = [...currentLifecycleCounts];
      return loaded;
    },
    enabled: Boolean(publicClient),
    refetchInterval: 15_000,
  });
  const refetchOrders = orders.refetch;
  const [now, setNow] = useState(() => Date.now());
  useWatchContractEvent({
    address,
    abi: v2MarketAbi,
    onLogs: (logs) => {
      const updates = logs.flatMap((log) => {
        const lifecycle = log as {
          eventName?: string;
          args?: { orderId?: bigint; sharesRemaining?: bigint };
        };
        if (lifecycle.args?.orderId === undefined) return [];
        if (lifecycle.eventName === "SellOrderFilled") {
          return [
            {
              id: lifecycle.args.orderId,
              sharesRemaining: lifecycle.args.sharesRemaining ?? 0n,
            },
          ];
        }
        if (
          lifecycle.eventName === "SellOrderCancelled" ||
          lifecycle.eventName === "SellOrderRecovered"
        ) {
          return [{ id: lifecycle.args.orderId, sharesRemaining: 0n }];
        }
        return [];
      });
      if (updates.length) {
        queryClient.setQueryData<Order[]>(
          ["v2-orders", address],
          (cached = []) => applyOrderLifecycleUpdates(cached, updates),
        );
      }
      void state.refetch();
      void proceedsState.refetch();
      void orders.refetch();
    },
  });
  useEffect(() => {
    void refetchOrders();
  }, [
    nextOrderId,
    totalFills,
    totalCancellations,
    totalRecoveries,
    refetchOrders,
  ]);
  const visibleOrders = useMemo(
    () =>
      (orders.data ?? [])
        .filter((order) => order.sharesRemaining > 0n)
        .sort((left, right) =>
          left.priceWad < right.priceWad
            ? -1
            : left.priceWad > right.priceWad
              ? 1
              : 0,
        ),
    [orders.data],
  );
  useEffect(() => {
    const nextExpiry = Math.min(
      ...visibleOrders
        .map((order) => Number(order.expiry) * 1000)
        .filter((expiry) => expiry > now),
    );
    if (!Number.isFinite(nextExpiry)) return;
    const timeout = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(nextExpiry - now + 50, 2_147_483_647),
    );
    return () => window.clearTimeout(timeout);
  }, [now, visibleOrders]);
  const isSepolia = chainId === sepolia.id;

  function createOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!account || !isSepolia) return;
    setOrderError(undefined);
    const data = new FormData(event.currentTarget);
    try {
      const shares = parseUnits(String(data.get("shares")), collateralDecimals);
      const priceWad = parsePricePercentage(String(data.get("price")));
      const expiry = BigInt(
        Math.floor(new Date(String(data.get("expiry"))).getTime() / 1000),
      );
      validateOrderExpiry(
        expiry,
        BigInt(Math.floor(Date.now() / 1000)),
        closeTime,
      );
      if (shares <= 0n || priceWad <= 0n || priceWad > 10n ** 18n) return;
      writeContract({
        address,
        abi,
        functionName: "createSellOrder",
        args: [BigInt(selectedOutcome), shares, priceWad, expiry],
        chainId: sepolia.id,
      });
    } catch (caught) {
      setOrderError(
        caught instanceof Error ? caught.message : "Enter a valid sell order.",
      );
    }
  }

  function fill(order: Order) {
    if (!account || !isSepolia) return;
    try {
      const shares = parseUnits(
        fillAmounts[order.id.toString()] ?? "",
        collateralDecimals,
      );
      if (shares <= 0n || shares > order.sharesRemaining) return;
      const payment = quoteOrderPayment(shares, order.priceWad);
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 300);
      const allowance = (tokenAllowance.data as bigint | undefined) ?? 0n;
      if (collateralToken !== zeroAddress && allowance < payment) {
        writeContract({
          address: collateralToken,
          abi: erc20Abi,
          functionName: "approve",
          args: [address, payment],
          chainId: sepolia.id,
        });
      } else {
        writeContract(
          collateralToken === zeroAddress
            ? {
                address,
                abi,
                functionName: "fillSellOrder",
                args: [order.id, shares, payment, deadline],
                value: payment,
                chainId: sepolia.id,
              }
            : {
                address,
                abi: v3MarketAbi,
                functionName: "fillSellOrderToken",
                args: [order.id, shares, payment, deadline],
                chainId: sepolia.id,
              },
        );
      }
    } catch {
      return;
    }
  }

  function orderAction(
    functionName: "cancelSellOrder" | "recoverSellOrder",
    orderId: bigint,
  ) {
    if (!account || !isSepolia) return;
    writeContract({
      address,
      abi,
      functionName,
      args: [orderId],
      chainId: sepolia.id,
    });
  }

  return (
    <div className="chart orderBook">
      <p>{version.toUpperCase()} ON-CHAIN SELL ORDERS</p>
      <p className="fine">
        Orders and escrow are stored by this Sepolia contract. No database is
        required to fill or cancel them.
      </p>
      {!tradingClosed && (
        <form onSubmit={createOrder} className="orderForm">
          <label htmlFor="sell-outcome">Outcome</label>
          <select
            id="sell-outcome"
            value={selectedOutcome}
            onChange={(event) => setSelectedOutcome(Number(event.target.value))}
          >
            {outcomes.map((name, index) => (
              <option value={index} key={name}>
                {name}
              </option>
            ))}
          </select>
          <label htmlFor="sell-shares">Shares to escrow</label>
          <input id="sell-shares" name="shares" inputMode="decimal" required />
          <label htmlFor="sell-price">Price (% of one-wei payout)</label>
          <input
            id="sell-price"
            name="price"
            type="number"
            min="0.01"
            max="100"
            step="0.01"
            required
          />
          <label htmlFor="sell-expiry">Order expiry</label>
          <input
            id="sell-expiry"
            name="expiry"
            type="datetime-local"
            min={formatLocalDateTime(now)}
            max={formatLocalDateTime(Number(closeTime) * 1000)}
            required
          />
          <button
            className="secondary"
            disabled={!account || !isSepolia || isPending}
          >
            Create sell order
          </button>
        </form>
      )}
      {orderError && (
        <p className="formMessage error" role="alert">
          {orderError}
        </p>
      )}
      {orders.isLoading && <p className="fine">Loading on-chain orders…</p>}
      {orders.isError && (
        <div role="alert" className="formMessage error">
          Unable to reconstruct the order book from Sepolia.
          <button className="add" onClick={() => orders.refetch()}>
            Retry
          </button>
        </div>
      )}
      {orders.isSuccess && !visibleOrders.length && (
        <p className="fine">No active sell orders.</p>
      )}
      {visibleOrders.map((order) => {
        const expired = Number(order.expiry) * 1000 <= now;
        const ownOrder = account?.toLowerCase() === order.seller.toLowerCase();
        let fillNeedsApproval = false;
        try {
          const requestedShares = parseUnits(
            fillAmounts[order.id.toString()] ?? "",
            collateralDecimals,
          );
          const requestedPayment = quoteOrderPayment(
            requestedShares,
            order.priceWad,
          );
          fillNeedsApproval =
            collateralToken !== zeroAddress &&
            ((tokenAllowance.data as bigint | undefined) ?? 0n) <
              requestedPayment;
        } catch {
          fillNeedsApproval = false;
        }
        return (
          <article className="betRow" key={order.id.toString()}>
            <div>
              <b>{outcomes[order.outcome] ?? `Outcome ${order.outcome}`}</b>
              <span>
                {Number(order.priceWad) / 1e16}% ·{" "}
                {formatUnits(order.sharesRemaining, collateralDecimals)} shares
                · expires{" "}
                {new Date(Number(order.expiry) * 1000).toLocaleString()}
              </span>
            </div>
            {ownOrder ? (
              <button
                className="add"
                disabled={!isSepolia || isPending}
                onClick={() =>
                  orderAction(
                    tradingClosed || expired
                      ? "recoverSellOrder"
                      : "cancelSellOrder",
                    order.id,
                  )
                }
              >
                {tradingClosed || expired ? "Recover" : "Cancel"}
              </button>
            ) : (
              <div>
                <label htmlFor={`fill-${order.id}`}>Shares to buy</label>
                <input
                  id={`fill-${order.id}`}
                  inputMode="decimal"
                  value={fillAmounts[order.id.toString()] ?? ""}
                  onChange={(event) =>
                    setFillAmounts((current) => ({
                      ...current,
                      [order.id.toString()]: event.target.value,
                    }))
                  }
                />
                <button
                  className="add"
                  disabled={
                    !account ||
                    !isSepolia ||
                    isPending ||
                    tradingClosed ||
                    expired
                  }
                  onClick={() => fill(order)}
                >
                  {fillNeedsApproval
                    ? `Approve ${collateralSymbol}`
                    : "Fill order"}
                </button>
              </div>
            )}
          </article>
        );
      })}
      {proceeds > 0n && (
        <button
          className="secondary"
          disabled={!isSepolia || isPending}
          onClick={() =>
            writeContract({
              address,
              abi,
              functionName: "claimProceeds",
              chainId: sepolia.id,
            })
          }
        >
          Claim {formatUnits(proceeds, collateralDecimals)} {collateralSymbol}{" "}
          sale proceeds
        </button>
      )}
      {receipt.isSuccess && (
        <button
          className="add"
          onClick={() => {
            state.refetch();
            proceedsState.refetch();
            orders.refetch();
            tokenAllowance.refetch();
          }}
        >
          Transaction confirmed · refresh orders
        </button>
      )}
      {error && (
        <p className="formMessage error" role="alert">
          {error.message}
        </p>
      )}
    </div>
  );
}

async function loadOrders(
  client: PublicClient,
  address: Address,
  nextOrderId: bigint,
  totalFills: bigint,
  totalCancellations: bigint,
  totalRecoveries: bigint,
  closeTime: bigint,
  cached: Order[],
  lifecycleChanged: boolean,
  lifecycleRolledBack: boolean,
): Promise<Order[]> {
  if (nextOrderId <= 1n) return cached;
  if (lifecycleRolledBack || BigInt(cached.length) < nextOrderId - 1n) {
    return reconstructOrderHistory(
      client,
      address,
      nextOrderId - 1n,
      totalFills,
      totalCancellations,
      totalRecoveries,
    );
  }
  const ids = orderIdsToRefresh(
    cached,
    [],
    BigInt(Math.floor(Date.now() / 1000)),
    closeTime,
    lifecycleChanged,
  );
  if (!ids.length) return cached;
  const states = await Promise.all(
    ids.map((orderId) =>
      client.readContract({
        address,
        abi: v2MarketAbi,
        functionName: "sellOrders",
        args: [orderId],
      }),
    ),
  );
  const refreshed = new Map(
    states.map((state, index) => [
      ids[index],
      {
        id: ids[index],
        seller: state[0],
        expiry: state[1],
        outcome: Number(state[2]),
        sharesRemaining: state[3],
        priceWad: state[4],
      } satisfies Order,
    ]),
  );
  return [
    ...cached.map((order) => refreshed.get(order.id) ?? order),
    ...ids
      .filter((id) => !cached.some((order) => order.id === id))
      .map((id) => refreshed.get(id)!),
  ];
}

async function reconstructOrderHistory(
  client: PublicClient,
  address: Address,
  totalOrders: bigint,
  totalFills: bigint,
  totalCancellations: bigint,
  totalRecoveries: bigint,
): Promise<Order[]> {
  const latestBlock = await client.getBlockNumber();
  const [created, filled, cancelled, recovered] = await Promise.all([
    scanEventLogsInChunks({
      latestBlock,
      totalEvents: totalOrders,
      getLogs: ({ fromBlock, toBlock }) =>
        client.getContractEvents({
          address,
          abi: v2MarketAbi,
          eventName: "SellOrderCreated",
          fromBlock,
          toBlock,
        }),
    }),
    scanEventLogsInChunks({
      latestBlock,
      totalEvents: totalFills,
      getLogs: ({ fromBlock, toBlock }) =>
        client.getContractEvents({
          address,
          abi: v2MarketAbi,
          eventName: "SellOrderFilled",
          fromBlock,
          toBlock,
        }),
    }),
    scanEventLogsInChunks({
      latestBlock,
      totalEvents: totalCancellations,
      getLogs: ({ fromBlock, toBlock }) =>
        client.getContractEvents({
          address,
          abi: v2MarketAbi,
          eventName: "SellOrderCancelled",
          fromBlock,
          toBlock,
        }),
    }),
    scanEventLogsInChunks({
      latestBlock,
      totalEvents: totalRecoveries,
      getLogs: ({ fromBlock, toBlock }) =>
        client.getContractEvents({
          address,
          abi: v2MarketAbi,
          eventName: "SellOrderRecovered",
          fromBlock,
          toBlock,
        }),
    }),
  ]);
  const orders = created.map((event) => ({
    id: event.args.orderId!,
    seller: event.args.seller!,
    expiry: event.args.expiry!,
    outcome: Number(event.args.outcome!),
    sharesRemaining: event.args.shares!,
    priceWad: event.args.priceWad!,
  }));
  const fillUpdates = filled.map((event) => ({
    id: event.args.orderId!,
    sharesRemaining: event.args.sharesRemaining!,
  }));
  const closeUpdates = [...cancelled, ...recovered].map((event) => ({
    id: event.args.orderId!,
    sharesRemaining: 0n,
  }));
  return applyOrderLifecycleUpdates(orders, [...fillUpdates, ...closeUpdates]);
}
