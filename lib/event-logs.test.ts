import { describe, expect, it, vi } from "vitest";
import { scanEventLogsInChunks } from "./event-logs";

describe("scanEventLogsInChunks", () => {
  it("uses bounded ranges and stops after finding the expected events", async () => {
    const getLogs = vi
      .fn()
      .mockResolvedValueOnce(["newer"])
      .mockResolvedValueOnce(["older"]);

    await expect(
      scanEventLogsInChunks({
        latestBlock: 120_000n,
        totalEvents: 2n,
        blockRange: 50_000n,
        getLogs,
      }),
    ).resolves.toEqual(["older", "newer"]);
    expect(getLogs).toHaveBeenNthCalledWith(1, {
      fromBlock: 70_001n,
      toBlock: 120_000n,
    });
    expect(getLogs).toHaveBeenNthCalledWith(2, {
      fromBlock: 20_001n,
      toBlock: 70_000n,
    });
  });

  it("does not make RPC requests when the contract reports no bets", async () => {
    const getLogs = vi.fn();
    await expect(
      scanEventLogsInChunks({
        latestBlock: 120_000n,
        totalEvents: 0n,
        getLogs,
      }),
    ).resolves.toEqual([]);
    expect(getLogs).not.toHaveBeenCalled();
  });
});
