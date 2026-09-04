import { describe, expect, it } from "vitest";
import {
  formatLocalDateTime,
  parsePricePercentage,
  quoteOrderPayment,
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
});
