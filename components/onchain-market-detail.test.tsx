import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnchainMarketDetail } from "./onchain-market-detail";

const creator = "0x000000000000000000000000000000000000cafe";
const arbitrator = "0x000000000000000000000000000000000000a11c";
const market = "0x0000000000000000000000000000000000000001";
const writeContract = vi.fn();
const mockState = vi.hoisted(() => ({ quoteReady: true, status: 1 }));

vi.mock("wagmi", () => ({
  useAccount: vi.fn(() => ({ address: creator })),
  useReadContracts: vi.fn(({ contracts }: { contracts: unknown[] }) =>
    contracts.length === 1
      ? {
          data: [{ result: 1n }],
          isLoading: !mockState.quoteReady,
          isSuccess: mockState.quoteReady,
          refetch: vi.fn(),
        }
      : contracts.length === 2
        ? {
            data: [{ result: 15n * 10n ** 17n }, { result: 0n }],
            refetch: vi.fn(),
          }
        : {
            data: [
              { result: "Will this test pass?" },
              { result: "Resolves Yes when the test passes." },
              { result: ["Yes", "No"] },
              { result: BigInt(Math.floor(Date.now() / 1000) + 3_600) },
              { result: BigInt(Math.floor(Date.now() / 1000) + 7_200) },
              { result: arbitrator },
              { result: creator },
              { result: mockState.status },
              { result: 2n * 10n ** 18n },
              { result: 1n * 10n ** 18n },
              { result: 2n },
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
  beforeEach(() => {
    mockState.quoteReady = true;
    mockState.status = 1;
    writeContract.mockClear();
  });
  afterEach(cleanup);

  it("disables purchases until the current quote succeeds", () => {
    mockState.quoteReady = false;
    mockState.status = 0;
    render(<OnchainMarketDetail address={market} />);

    expect(
      screen.getByRole("button", { name: "Loading quote…" }),
    ).toBeDisabled();
  });

  it("shows creator identity and exposes the creator remainder claim", () => {
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getAllByText(creator)).toHaveLength(1);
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

  it("shows live volume, bet count, and connected-wallet positions", () => {
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText("Trading volume")).toBeInTheDocument();
    expect(screen.getByText("Total bets")).toBeInTheDocument();
    expect(screen.getByText("YOUR SHARES")).toBeInTheDocument();
    expect(screen.getByText("1.5")).toBeInTheDocument();
  });
});
