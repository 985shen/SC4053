import { describe, expect, it } from "vitest";
import { formatMarketDateTime } from "./date-time";

describe("formatMarketDateTime", () => {
  it("formats a live Unix timestamp with an English month", () => {
    expect(formatMarketDateTime(Date.UTC(2026, 8, 9, 5, 42, 12))).toBe(
      "9 Sep 2026 5:42:12 AM",
    );
  });

  it("formats evening times and single-digit seconds", () => {
    expect(formatMarketDateTime("2026-12-12T20:12:05.000Z")).toBe(
      "12 Dec 2026 8:12:05 PM",
    );
  });

  it("formats demo-market dates at midnight", () => {
    expect(formatMarketDateTime("2027-12-01T00:00:00.000Z")).toBe(
      "1 Dec 2027 12:00:00 AM",
    );
  });

  it("returns a placeholder for an invalid date", () => {
    expect(formatMarketDateTime("not-a-date")).toBe("—");
  });
});
