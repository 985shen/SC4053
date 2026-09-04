export const PRICE_SCALE = 10n ** 18n;

/** Converts a percentage string (0, 100] into the contract's 1e18 price scale. */
export function parsePricePercentage(value: string): bigint {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) throw new Error("Invalid price");
  const [whole, fraction = ""] = trimmed.split(".");
  const hundredths = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (hundredths <= 0n || hundredths > 10_000n)
    throw new Error("Invalid price");
  return hundredths * 10n ** 14n;
}

/** Quotes a fill with the same upward rounding used by PredictionMarketV2. */
export function quoteOrderPayment(shares: bigint, priceWad: bigint): bigint {
  if (shares <= 0n || priceWad <= 0n || priceWad > PRICE_SCALE) {
    throw new Error("Invalid order amount");
  }
  return (shares * priceWad + PRICE_SCALE - 1n) / PRICE_SCALE;
}

/** Formats a Unix timestamp for a datetime-local input without converting it to UTC fields. */
export function formatLocalDateTime(timestampMs: number): string {
  const value = new Date(timestampMs);
  const pad = (part: number) => part.toString().padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

/** Enforces the same open interval used by createSellOrder. */
export function validateOrderExpiry(
  expiry: bigint,
  now: bigint,
  closeTime: bigint,
): void {
  if (expiry <= now) throw new Error("Choose an order expiry in the future.");
  if (expiry > closeTime)
    throw new Error("Order expiry cannot be after trading closes.");
}

/** Returns cached IDs needing reconciliation plus IDs not loaded before. */
export function orderIdsToRefresh(
  cached: ReadonlyArray<{
    id: bigint;
    sharesRemaining: bigint;
    expiry: bigint;
  }>,
  discoveredIds: readonly bigint[],
  now: bigint,
  closeTime: bigint,
  includeInactive = false,
): bigint[] {
  const cachedIds = new Set(cached.map((order) => order.id));
  return [
    ...cached
      .filter(
        (order) =>
          order.sharesRemaining > 0n &&
          (includeInactive || (order.expiry > now && now < closeTime)),
      )
      .map((order) => order.id),
    ...discoveredIds.filter((id) => !cachedIds.has(id)),
  ];
}

export function applyOrderLifecycleUpdates<
  T extends { id: bigint; sharesRemaining: bigint },
>(
  cached: readonly T[],
  updates: readonly { id: bigint; sharesRemaining: bigint }[],
): T[] {
  const remainingById = new Map(
    updates.map((update) => [update.id, update.sharesRemaining]),
  );
  return cached.map((order) => {
    const sharesRemaining = remainingById.get(order.id);
    return sharesRemaining === undefined
      ? order
      : { ...order, sharesRemaining };
  });
}

/** Detects a chain reorganization that removed a previously observed lifecycle event. */
export function hasLifecycleCounterRollback(
  previous: readonly bigint[],
  current: readonly bigint[],
): boolean {
  return current.some((count, index) => count < previous[index]);
}
