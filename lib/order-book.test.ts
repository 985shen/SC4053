import { describe, expect, it } from "vitest";
import {
  applyOrderLifecycleUpdates,
  formatLocalDateTime,
  hasLifecycleCounterRollback,
  parsePricePercentage,
  orderIdsToRefresh,
  quoteOrderPayment,
  validateOrderExpiry,
} from "./order-book";

describe("V2 order pricing", () => {
  it("converts percentages to the contract price scale", () => {
    expect(parsePricePercentage("50")).toBe(500000000000000000n);
    expect(parsePricePercentage("33.25")).toBe(332500000000000000n);
    expect(parsePricePercentage("100")).toBe(10n ** 18n);
  });

  it("rejects invalid prices", () => {
    expect(() => parsePricePercentage("0")).toThrow();
    expect(() => parsePricePercentage("100.01")).toThrow();
    expect(() => parsePricePercentage("1.234")).toThrow();
  });

  it("rounds fill payments upward", () => {
    expect(quoteOrderPayment(3n, 5n * 10n ** 17n)).toBe(2n);
    expect(quoteOrderPayment(2n, 5n * 10n ** 17n)).toBe(1n);
  });

  it("formats datetime bounds from local wall-clock fields", () => {
    const localClose = new Date(2030, 4, 6, 7, 8).getTime();
    expect(formatLocalDateTime(localClose)).toBe("2030-05-06T07:08");
  });

  it("requires expiry after now and no later than close", () => {
    expect(() => validateOrderExpiry(101n, 100n, 200n)).not.toThrow();
    expect(() => validateOrderExpiry(100n, 100n, 200n)).toThrow(
      "Choose an order expiry in the future.",
    );
    expect(() => validateOrderExpiry(201n, 100n, 200n)).toThrow(
      "Order expiry cannot be after trading closes.",
    );
  });

  it("refreshes active and newly discovered orders without polling inactive history", () => {
    expect(
      orderIdsToRefresh(
        [
          { id: 1n, sharesRemaining: 0n, expiry: 200n },
          { id: 2n, sharesRemaining: 5n, expiry: 200n },
        ],
        [1n, 2n, 3n],
        100n,
        300n,
      ),
    ).toEqual([2n, 3n]);
  });

  it("stops polling expired orders and applies terminal lifecycle events", () => {
    const cached = [
      { id: 1n, sharesRemaining: 5n, expiry: 100n },
      { id: 2n, sharesRemaining: 5n, expiry: 300n },
    ];
    expect(orderIdsToRefresh(cached, [], 100n, 400n)).toEqual([2n]);
    expect(orderIdsToRefresh(cached, [], 100n, 400n, true)).toEqual([1n, 2n]);
    expect(
      applyOrderLifecycleUpdates(cached, [{ id: 1n, sharesRemaining: 0n }]),
    ).toEqual([
      { id: 1n, sharesRemaining: 0n, expiry: 100n },
      { id: 2n, sharesRemaining: 5n, expiry: 300n },
    ]);
  });

  it("detects lifecycle counter rollbacks caused by a reorganization", () => {
    expect(hasLifecycleCounterRollback([4n, 2n, 1n], [3n, 2n, 1n])).toBe(true);
    expect(hasLifecycleCounterRollback([4n, 2n, 1n], [4n, 3n, 1n])).toBe(false);
    expect(hasLifecycleCounterRollback([4n, 2n, 1n], [4n, 2n, 1n])).toBe(false);
  });
});
