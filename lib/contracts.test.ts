import { describe, expect, it } from "vitest";
import {
  parseFactoryAddress,
  parseFactoryAddresses,
  v4MarketAbi,
  v5FactoryAbi,
  v6FactoryAbi,
  v7FactoryAbi,
  v5MarketAbi,
  v6MarketAbi,
  v7MarketAbi,
  reputationRegistryAbi,
} from "./contracts";

describe("parseFactoryAddress", () => {
  it("normalizes a valid configured address", () => {
    expect(
      parseFactoryAddress(" 0x0000000000000000000000000000000000000001 "),
    ).toBe("0x0000000000000000000000000000000000000001");
  });

  it("rejects invalid configured addresses", () => {
    expect(parseFactoryAddress("not-an-address")).toBeUndefined();
    expect(parseFactoryAddress("  ")).toBeUndefined();
    expect(parseFactoryAddress(undefined)).toBeUndefined();
  });
});

describe("parseFactoryAddresses", () => {
  it("parses and deduplicates a comma-separated factory list", () => {
    expect(
      parseFactoryAddresses(
        " 0x0000000000000000000000000000000000000001, 0x0000000000000000000000000000000000000002,0x0000000000000000000000000000000000000001 ",
      ),
    ).toEqual([
      "0x0000000000000000000000000000000000000001",
      "0x0000000000000000000000000000000000000002",
    ]);
  });

  it("rejects the complete list when any entry is invalid", () => {
    expect(
      parseFactoryAddresses(
        "0x0000000000000000000000000000000000000001,invalid",
      ),
    ).toEqual([]);
  });
});

describe("v4MarketAbi", () => {
  it("includes the event emitted by permissionless reputation finalization", () => {
    expect(
      v4MarketAbi.some(
        (entry) =>
          entry.type === "event" && entry.name === "ReputationFinalized",
      ),
    ).toBe(true);
  });
});

describe("reputationRegistryAbi", () => {
  it("includes the global reputation update event", () => {
    expect(
      reputationRegistryAbi.some(
        (entry) => entry.type === "event" && entry.name === "ReputationUpdated",
      ),
    ).toBe(true);
  });
});

describe("v5MarketAbi", () => {
  it("includes the reputation-weighted commit-reveal voting actions", () => {
    for (const name of [
      "commitVote",
      "revealVote",
      "tallyVotes",
      "disputeVoteResult",
      "finalizeVoteResult",
      "resolveDispute",
    ]) {
      expect(
        v5MarketAbi.some(
          (entry) => entry.type === "function" && entry.name === name,
        ),
      ).toBe(true);
    }
  });
});

describe("V6 ABI boundaries", () => {
  it("defines a factory ABI independently from V5", () => {
    expect(v6FactoryAbi).not.toBe(v5FactoryAbi);
    expect(v6FactoryAbi).toEqual(v5FactoryAbi);
  });

  it("preserves the V5 voting interface under an independent version", () => {
    expect(v6MarketAbi).not.toBe(v5MarketAbi);
    expect(v6MarketAbi).toEqual(v5MarketAbi);
  });
});

describe("V7 ABI boundaries", () => {
  it("defines a factory ABI independently from the failed V6 deployment", () => {
    expect(v7FactoryAbi).not.toBe(v6FactoryAbi);
    expect(v7FactoryAbi).toEqual(v6FactoryAbi);
  });

  it("preserves voting behavior under an independent V7 ABI", () => {
    expect(v7MarketAbi).not.toBe(v6MarketAbi);
    expect(v7MarketAbi).toEqual(v6MarketAbi);
  });
});
