import "@testing-library/jest-dom/vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnchainMarkets } from "./onchain-markets";

const state = vi.hoisted(() => ({
  factoryRefetch: vi.fn(),
  factoryError: false,
  marketsRefetch: vi.fn(),
  marketError: false,
  collateralError: false,
  collateralLoading: false,
  collateralRefetch: vi.fn(),
  closeTime: 2_000_000_000n,
}));

vi.mock("@/lib/contracts", () => ({
  factoryAbi: [],
  factoryAddress: "0x0000000000000000000000000000000000000001",
  factoryAddresses: [
    "0x0000000000000000000000000000000000000001",
    "0x0000000000000000000000000000000000000003",
  ],
  configuredFactories: [
    {
      address: "0x0000000000000000000000000000000000000001",
      version: "v1",
    },
    {
      address: "0x0000000000000000000000000000000000000003",
      version: "v3",
    },
  ],
  factoryConfigurationError: false,
  marketAbi: [],
  v2MarketAbi: [],
  v3MarketAbi: [],
  v4MarketAbi: [],
  v5MarketAbi: [],
  v6MarketAbi: [],
  v7MarketAbi: [],
  erc20Abi: [],
}));

vi.mock("wagmi", () => ({
  useReadContracts: vi.fn(({ contracts }) => {
    const functionName = contracts[0]?.functionName;
    if (functionName === "collateralToken") {
      return {
        data: state.collateralLoading
          ? undefined
          : state.collateralError
            ? [{ status: "failure", error: new Error("RPC failed") }]
            : [
                {
                  status: "success",
                  result: "0x0000000000000000000000000000000000000005",
                },
                { status: "success", result: 6 },
              ],
        isError: state.collateralError,
        isLoading: state.collateralLoading,
        refetch: state.collateralRefetch,
      };
    }
    if (functionName === "symbol") {
      return {
        data: [{ status: "success", result: "kSGD" }],
        isError: false,
        isLoading: false,
        refetch: vi.fn(),
      };
    }
    return contracts.length === 2
      ? {
          data: state.factoryError
            ? [{ status: "failure", error: new Error("RPC failed") }]
            : [
                {
                  status: "success",
                  result: ["0x0000000000000000000000000000000000000002"],
                },
                {
                  status: "success",
                  result: ["0x0000000000000000000000000000000000000004"],
                },
              ],
          isError: false,
          isLoading: false,
          refetch: state.factoryRefetch,
        }
      : {
          data: state.marketError
            ? [{ status: "failure", error: new Error("RPC failed") }]
            : [
                { status: "success", result: "Will this load?" },
                { status: "success", result: ["Yes", "No"] },
                { status: "success", result: 1n * 10n ** 18n },
                { status: "success", result: state.closeTime },
                { status: "success", result: 2_100_000_000n },
                { status: "success", result: 0 },
                {
                  status: "success",
                  result: [60n * 10n ** 16n, 40n * 10n ** 16n],
                },
                { status: "success", result: 3n },
                { status: "success", result: 60n * 60n },
                { status: "success", result: "Will this also load?" },
                { status: "success", result: ["Up", "Down"] },
                { status: "success", result: 2n * 10n ** 18n },
                { status: "success", result: state.closeTime },
                { status: "success", result: 2_100_000_000n },
                { status: "success", result: 0 },
                {
                  status: "success",
                  result: [50n * 10n ** 16n, 50n * 10n ** 16n],
                },
                { status: "success", result: 1n },
                { status: "success", result: 7n * 24n * 60n * 60n },
              ],
          isError: false,
          refetch: state.marketsRefetch,
        };
  }),
}));

describe("OnchainMarkets read states", () => {
  beforeEach(() => {
    state.factoryError = false;
    state.marketError = false;
    state.collateralError = false;
    state.collateralLoading = false;
    state.closeTime = 2_000_000_000n;
    state.factoryRefetch.mockClear();
    state.marketsRefetch.mockClear();
    state.collateralRefetch.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows a recoverable factory read error", () => {
    state.factoryError = true;
    render(<OnchainMarkets />);

    expect(
      screen.getByText("Unable to load the configured factory from Sepolia."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(state.factoryRefetch).toHaveBeenCalledOnce();
  });

  it("shows a recoverable partial market read error", () => {
    state.marketError = true;
    render(<OnchainMarkets />);

    expect(
      screen.getByText("Some market details could not be loaded from Sepolia."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(state.marketsRefetch).toHaveBeenCalledOnce();
  });

  it("shows status, probabilities, resolution date, and bet count", () => {
    render(<OnchainMarkets filter="Open" />);

    const resultRows = document.querySelectorAll(
      ".card .chartRow.resultRow.cardResultRow",
    );
    expect(resultRows).toHaveLength(4);
    expect(document.querySelector(".card .dot")).not.toBeInTheDocument();
    expect(resultRows[0]?.querySelector(".bar i")).not.toHaveClass("noOutcome");
    expect(resultRows[1]?.querySelector(".bar i")).toHaveClass("noOutcome");
    expect(screen.getAllByText("Open")).toHaveLength(2);
    expect(screen.getByText("60.00%")).toBeInTheDocument();
    expect(screen.getByText("40.00%")).toBeInTheDocument();
    expect(screen.getAllByText("Resolves")).toHaveLength(2);
    expect(screen.getAllByText("18 May 2033 3:33:20 AM")).toHaveLength(2);
    expect(screen.getAllByText("18 Jul 2036 1:20:00 PM")).toHaveLength(2);
    expect(screen.getAllByText("Bets")).toHaveLength(2);
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Will this also load?")).toBeInTheDocument();
    expect(screen.getByText(/V1.2 · 1 ETH/)).toBeInTheDocument();
    expect(screen.getByText(/V3 · 2000000000000 kSGD/)).toBeInTheDocument();
  });

  it("does not label unresolved V3 collateral as ETH while loading", () => {
    state.collateralLoading = true;
    render(<OnchainMarkets />);

    expect(
      screen.getByText("Loading V3–V7 collateral details…"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/V3 · .* ETH/)).not.toBeInTheDocument();
  });

  it("shows a retryable error when V3 collateral metadata fails", () => {
    state.collateralError = true;
    render(<OnchainMarkets />);

    expect(
      screen.getByText(
        "Some V3–V7 collateral details could not be loaded from Sepolia.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(state.collateralRefetch).toHaveBeenCalledOnce();
    expect(screen.queryByText(/V3 · .* ETH/)).not.toBeInTheDocument();
  });

  it("applies the closed filter to Sepolia markets", () => {
    render(<OnchainMarkets filter="Closed" />);

    expect(screen.queryByText("Will this load?")).not.toBeInTheDocument();
    expect(screen.getByText("No closed live markets.")).toBeInTheDocument();
  });

  it("moves a market to Closed as soon as its close-time boundary passes", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-02T08:00:00Z"));
    state.closeTime = BigInt(Math.floor(Date.now() / 1000) + 1);
    render(<OnchainMarkets filter="Open" />);

    expect(screen.getByText("Will this load?")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1_100));
    expect(screen.queryByText("Will this load?")).not.toBeInTheDocument();
    expect(screen.getByText("No open live markets.")).toBeInTheDocument();
  });
});
