import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Create from "./page";

const state = vi.hoisted(() => ({
  chainId: 11155111,
  writeContract: vi.fn(),
}));

vi.mock("@/components/wallet-button", () => ({
  WalletButton: () => <button>Wallet</button>,
}));

vi.mock("@/lib/contracts", () => ({
  factoryAbi: [],
  factoryAddress: "0x0000000000000000000000000000000000000001",
  v2FactoryAddress: undefined,
  factoryConfigurationError: false,
  v3FactoryAddress: undefined,
  v3FactoryAbi: [],
  erc20Abi: [],
}));

vi.mock("wagmi", () => ({
  useAccount: vi.fn(() => ({
    address: "0x000000000000000000000000000000000000cafe",
    chainId: state.chainId,
    isConnected: true,
  })),
  useWaitForTransactionReceipt: vi.fn(() => ({ isSuccess: false })),
  useReadContract: vi.fn(() => ({ data: undefined, refetch: vi.fn() })),
  useReadContracts: vi.fn(() => ({ data: undefined })),
  useWriteContract: vi.fn(() => ({
    data: undefined,
    error: undefined,
    isPending: false,
    writeContract: state.writeContract,
  })),
}));

function completeForm() {
  fireEvent.change(screen.getByLabelText("Market question"), {
    target: { value: "Will the integration test pass?" },
  });
  fireEvent.change(screen.getByLabelText("Description"), {
    target: {
      value: "Resolves Yes when the complete integration test passes.",
    },
  });
  fireEvent.change(screen.getByLabelText("Trading deadline"), {
    target: { value: "2099-01-01T12:00" },
  });
  fireEvent.change(screen.getByLabelText("Resolution date"), {
    target: { value: "2099-01-02T12:00" },
  });
  fireEvent.change(screen.getByLabelText("Arbitrator wallet"), {
    target: { value: "0x000000000000000000000000000000000000a11c" },
  });
  fireEvent.change(screen.getByLabelText("Initial liquidity"), {
    target: { value: "0.1" },
  });
}

describe("Create market", () => {
  beforeEach(() => {
    state.chainId = 11155111;
    state.writeContract.mockClear();
  });

  afterEach(cleanup);

  it("blocks creation outside Sepolia", () => {
    state.chainId = 1;
    render(<Create />);

    expect(
      screen.getByRole("button", { name: "Switch wallet to Sepolia" }),
    ).toBeDisabled();
  });

  it("rejects duplicate outcomes before requesting a transaction", () => {
    render(<Create />);
    completeForm();
    fireEvent.change(screen.getByLabelText("Outcome 2"), {
      target: { value: "Yes" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create market" }));

    expect(
      screen.getByText("Every outcome must be non-empty and unique."),
    ).toBeInTheDocument();
    expect(state.writeContract).not.toHaveBeenCalled();
  });

  it("pins valid creation writes to Sepolia", () => {
    render(<Create />);
    completeForm();
    fireEvent.click(screen.getByRole("button", { name: "Create market" }));

    expect(state.writeContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: "0x0000000000000000000000000000000000000001",
        chainId: 11155111,
        functionName: "createMarket",
        value: 100000000000000000n,
      }),
    );
  });
});
