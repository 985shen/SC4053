import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WalletButton } from "./wallet-button";

const connect = vi.fn();
const disconnect = vi.fn();
const switchChain = vi.fn();
const injected = { id: "injected", name: "Injected", uid: "injected-1" };
const walletConnect = {
  id: "walletConnect",
  name: "WalletConnect",
  uid: "wallet-connect-1",
};
const state = vi.hoisted(() => ({
  chainId: undefined as number | undefined,
  error: undefined as Error | undefined,
  isConnected: false,
  isPending: false,
}));

vi.mock("wagmi", () => ({
  useAccount: () => ({
    address: "0x000000000000000000000000000000000000cafe",
    chainId: state.chainId,
    isConnected: state.isConnected,
  }),
  useConnect: () => ({
    connect,
    connectors: [injected, walletConnect],
    error: state.error,
    isPending: state.isPending,
    variables: undefined,
  }),
  useDisconnect: () => ({ disconnect }),
  useSwitchChain: () => ({ switchChain }),
}));

afterEach(() => {
  cleanup();
  connect.mockClear();
  disconnect.mockClear();
  switchChain.mockClear();
  state.chainId = undefined;
  state.error = undefined;
  state.isConnected = false;
  state.isPending = false;
});

describe("WalletButton", () => {
  it("offers injected and WalletConnect options", () => {
    render(<WalletButton />);

    fireEvent.click(screen.getByRole("button", { name: "Browser wallet" }));
    fireEvent.click(screen.getByRole("button", { name: "WalletConnect" }));

    expect(connect).toHaveBeenNthCalledWith(1, { connector: injected });
    expect(connect).toHaveBeenNthCalledWith(2, { connector: walletConnect });
  });

  it("prompts a connected wallet to switch to Sepolia", () => {
    state.isConnected = true;
    state.chainId = 1;
    render(<WalletButton />);

    fireEvent.click(screen.getByRole("button", { name: "Switch to Sepolia" }));
    expect(switchChain).toHaveBeenCalledWith({ chainId: 11155111 });
  });

  it("shows a safe connection error", () => {
    state.error = new Error("sensitive provider details");
    render(<WalletButton />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Wallet connection failed. Please try again.",
    );
    expect(screen.queryByText(/sensitive provider details/)).toBeNull();
  });
});
