import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnchainMarkets } from "./onchain-markets";

const state = vi.hoisted(() => ({
  factoryRefetch: vi.fn(),
  factoryError: false,
  marketsRefetch: vi.fn(),
  marketError: false,
}));

vi.mock("@/lib/contracts", () => ({
  factoryAbi: [],
  factoryAddress: "0x0000000000000000000000000000000000000001",
  factoryConfigurationError: false,
  marketAbi: [],
}));

vi.mock("wagmi", () => ({
  useReadContract: vi.fn(() => ({
    data: state.factoryError
      ? undefined
      : ["0x0000000000000000000000000000000000000002"],
    isError: state.factoryError,
    isLoading: false,
    refetch: state.factoryRefetch,
  })),
  useReadContracts: vi.fn(() => ({
    data: state.marketError
      ? [{ status: "failure", error: new Error("RPC failed") }]
      : [
          { status: "success", result: "Will this load?" },
          { status: "success", result: ["Yes", "No"] },
          { status: "success", result: 1n * 10n ** 18n },
          { status: "success", result: 2_000_000_000n },
        ],
    isError: false,
    refetch: state.marketsRefetch,
  })),
}));

describe("OnchainMarkets read states", () => {
  beforeEach(() => {
    state.factoryError = false;
    state.marketError = false;
    state.factoryRefetch.mockClear();
    state.marketsRefetch.mockClear();
  });

  afterEach(cleanup);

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
});
