import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OnchainMarketDetail } from "./onchain-market-detail";

const creator = "0x000000000000000000000000000000000000cafe";
const arbitrator = "0x000000000000000000000000000000000000a11c";
const market = "0x0000000000000000000000000000000000000001";
const writeContract = vi.fn();

vi.mock("wagmi", () => ({
  useAccount: vi.fn(() => ({ address: creator })),
  useReadContracts: vi.fn(({ contracts }: { contracts: unknown[] }) =>
    contracts.length === 1
      ? { data: [{ result: 1n }], refetch: vi.fn() }
      : {
          data: [
            { result: "Will this test pass?" },
            { result: "Resolves Yes when the test passes." },
            { result: ["Yes", "No"] },
            { result: 1n },
            { result: 2n },
            { result: arbitrator },
            { result: creator },
            { result: 1 },
            { result: 2n * 10n ** 18n },
            { result: [60n * 10n ** 16n, 40n * 10n ** 16n] },
          ],
          refetch: vi.fn(),
        },
  ),
  useWaitForTransactionReceipt: vi.fn(() => ({ isSuccess: false })),
  useWriteContract: vi.fn(() => ({
    data: undefined,
    error: undefined,
    isPending: false,
    writeContract,
  })),
}));

describe("OnchainMarketDetail settlement", () => {
  beforeEach(() => writeContract.mockClear());

  it("shows creator identity and exposes the creator remainder claim", () => {
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText(creator)).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Claim creator liquidity remainder",
      }),
    );

    expect(writeContract).toHaveBeenCalledWith({
      address: market,
      abi: expect.any(Array),
      functionName: "claimCreatorRemainder",
    });
  });
});
