import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Create from "./page";

const state = vi.hoisted(() => ({
  chainId: 11155111,
  allowance: 0n,
  confirmedHash: undefined as `0x${string}` | undefined,
  knownTokensError: false,
  knownTokensLoading: false,
  knownTokensRefetch: vi.fn(),
  tokenDetailsError: false,
  tokenDetailsRefetch: vi.fn(),
  sportsTopicEnabled: true,
  registryError: false,
  registryLoading: false,
  registryRefetch: vi.fn(),
  topicsError: false,
  topicsLoading: false,
  topicsRefetch: vi.fn(),
  useV3: false,
  useV4: false,
  useV5: false,
  useV7: false,
  writeContract: vi.fn(),
}));

const token = "0x0000000000000000000000000000000000000004";

vi.mock("@/components/wallet-button", () => ({
  WalletButton: () => <button>Wallet</button>,
}));

vi.mock("@/lib/contracts", () => ({
  factoryAbi: [],
  factoryAddress: "0x0000000000000000000000000000000000000001",
  v2FactoryAddress: undefined,
  factoryConfigurationError: false,
  get v3FactoryAddress() {
    return state.useV3
      ? "0x0000000000000000000000000000000000000003"
      : undefined;
  },
  v3FactoryAbi: [],
  get v4FactoryAddress() {
    return state.useV4
      ? "0x0000000000000000000000000000000000000005"
      : undefined;
  },
  v4FactoryAbi: [],
  get v5FactoryAddress() {
    return state.useV5
      ? "0x0000000000000000000000000000000000000007"
      : undefined;
  },
  v5FactoryAbi: [],
  get v7FactoryAddress() {
    return state.useV7
      ? "0x0000000000000000000000000000000000000009"
      : undefined;
  },
  v7FactoryAbi: [],
  reputationRegistryAbi: [],
  erc20Abi: [],
}));

vi.mock("wagmi", () => ({
  useAccount: vi.fn(() => ({
    address: "0x000000000000000000000000000000000000cafe",
    chainId: state.chainId,
    isConnected: true,
  })),
  useWaitForTransactionReceipt: vi.fn(({ hash }: { hash?: `0x${string}` }) => ({
    isSuccess: hash !== undefined && hash === state.confirmedHash,
  })),
  useReadContract: vi.fn(({ functionName }: { functionName: string }) => {
    if (functionName === "allKnownTokens") {
      return {
        data: state.knownTokensLoading ? undefined : [token],
        isError: state.knownTokensError,
        isLoading: state.knownTokensLoading,
        refetch: state.knownTokensRefetch,
      };
    }
    if (functionName === "reputationRegistry") {
      return {
        data:
          (state.useV4 || state.useV5 || state.useV7) &&
          !state.registryLoading &&
          !state.registryError
            ? "0x0000000000000000000000000000000000000006"
            : undefined,
        isError: state.registryError,
        isLoading: state.registryLoading,
        refetch: state.registryRefetch,
      };
    }
    return {
      data: functionName === "allowance" ? state.allowance : undefined,
      isError: false,
      isLoading: false,
      refetch: vi.fn(),
    };
  }),
  useReadContracts: vi.fn(
    ({ contracts }: { contracts: { functionName: string }[] }) => ({
      data:
        contracts[0]?.functionName === "topics"
          ? state.topicsLoading
            ? undefined
            : ["Politics", "Sports", "Economics", "Technology"].map(
                (label) => ({
                  status: state.topicsError ? "failure" : "success",
                  result: [
                    label !== "Sports" || state.sportsTopicEnabled,
                    label,
                  ],
                }),
              )
          : state.tokenDetailsError
            ? [{ status: "failure" }, { status: "success", result: "kSGD" }]
            : [
                { status: "success", result: [true, 6] },
                { status: "success", result: "kSGD" },
              ],
      isError: contracts[0]?.functionName === "topics" && state.topicsError,
      isLoading: contracts[0]?.functionName === "topics" && state.topicsLoading,
      refetch:
        contracts[0]?.functionName === "topics"
          ? state.topicsRefetch
          : state.tokenDetailsRefetch,
    }),
  ),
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
    state.allowance = 0n;
    state.confirmedHash = undefined;
    state.knownTokensError = false;
    state.knownTokensLoading = false;
    state.tokenDetailsError = false;
    state.useV3 = false;
    state.useV4 = false;
    state.useV5 = false;
    state.useV7 = false;
    state.sportsTopicEnabled = true;
    state.registryError = false;
    state.registryLoading = false;
    state.registryRefetch.mockClear();
    state.topicsError = false;
    state.topicsLoading = false;
    state.topicsRefetch.mockClear();
    state.writeContract.mockClear();
    state.knownTokensRefetch.mockClear();
    state.tokenDetailsRefetch.mockClear();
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
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });

  it("creates V4 markets with an immutable topic", () => {
    state.useV4 = true;
    render(<Create />);
    completeForm();
    fireEvent.change(
      screen.getByRole("combobox", { name: /Forecasting topic/ }),
      {
        target: { value: "sports" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "Create market" }));

    expect(state.writeContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: "0x0000000000000000000000000000000000000005",
        functionName: "createNativeMarket",
        args: expect.arrayContaining([
          "0xecf68b55a3148ada593e183bf15435fbd3f76364946ed2169f5e36e27bc9eafd",
        ]),
        chainId: 11155111,
      }),
      expect.any(Object),
    );
  });

  it("prefers a configured V7 factory over V5 for corrected accelerated voting", () => {
    state.useV5 = true;
    state.useV7 = true;
    render(<Create />);
    completeForm();
    fireEvent.click(screen.getByRole("button", { name: "Create market" }));

    expect(state.writeContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: "0x0000000000000000000000000000000000000009",
        functionName: "createNativeMarket",
        chainId: 11155111,
      }),
      expect.any(Object),
    );
  });

  it("prefers a configured V5 factory for new voting markets", () => {
    state.useV4 = true;
    state.useV5 = true;
    render(<Create />);
    completeForm();
    fireEvent.click(screen.getByRole("button", { name: "Create market" }));

    expect(state.writeContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: "0x0000000000000000000000000000000000000007",
        functionName: "createNativeMarket",
        chainId: 11155111,
      }),
      expect.any(Object),
    );
  });

  it("omits V4 topics disabled by the registry", () => {
    state.useV4 = true;
    state.sportsTopicEnabled = false;
    render(<Create />);

    expect(
      screen.queryByRole("option", { name: "Sports" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Technology" }),
    ).toBeInTheDocument();
  });

  it("separates V4 topic loading from retryable failures", () => {
    state.useV4 = true;
    state.registryLoading = true;
    render(<Create />);
    expect(screen.getByText("Loading forecasting topics…")).toBeInTheDocument();
    expect(
      screen.queryByRole("alert", { name: /forecasting topics/i }),
    ).toBeNull();

    cleanup();
    state.registryLoading = false;
    state.registryError = true;
    render(<Create />);
    expect(
      screen.getByText("Unable to load forecasting topics."),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Retry forecasting topics" }),
    );
    expect(state.registryRefetch).toHaveBeenCalledOnce();
  });

  it("blocks creation and retries when the supported-token list fails", () => {
    state.useV3 = true;
    state.knownTokensError = true;
    render(<Create />);

    expect(
      screen.getByText("Unable to load the supported collateral tokens."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create market" }),
    ).toBeDisabled();
    expect(screen.getByLabelText("Collateral asset")).toBeDisabled();
    fireEvent.click(
      screen.getByRole("button", { name: "Retry collateral tokens" }),
    );
    expect(state.knownTokensRefetch).toHaveBeenCalledOnce();
  });

  it("blocks creation and retries when token configuration fails", () => {
    state.useV3 = true;
    state.tokenDetailsError = true;
    render(<Create />);

    expect(
      screen.getByText("Unable to load the supported collateral tokens."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create market" }),
    ).toBeDisabled();
    fireEvent.click(
      screen.getByRole("button", { name: "Retry collateral tokens" }),
    );
    expect(state.tokenDetailsRefetch).toHaveBeenCalledOnce();
  });

  it("does not report market creation after a token approval", () => {
    state.useV3 = true;
    state.confirmedHash =
      "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    state.writeContract.mockImplementationOnce((_, options) =>
      options.onSuccess(state.confirmedHash),
    );
    render(<Create />);

    fireEvent.change(screen.getByLabelText("Collateral asset"), {
      target: { value: token },
    });
    fireEvent.click(screen.getByRole("button", { name: "Approve kSGD" }));

    expect(
      screen.getByText(
        "Token approval confirmed. You can now create the market.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Market created successfully/),
    ).not.toBeInTheDocument();
  });

  it("does not relabel a confirmed approval while creation is submitted", () => {
    state.useV3 = true;
    const approvalHash =
      "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    const creationHash =
      "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
    state.confirmedHash = approvalHash;
    state.writeContract
      .mockImplementationOnce((_, options) => options.onSuccess(approvalHash))
      .mockImplementationOnce((_, options) => options.onSuccess(creationHash));
    const { rerender } = render(<Create />);

    fireEvent.change(screen.getByLabelText("Collateral asset"), {
      target: { value: token },
    });
    fireEvent.click(screen.getByRole("button", { name: "Approve kSGD" }));
    expect(screen.getByText(/Token approval confirmed/)).toBeInTheDocument();

    state.allowance = 100_000n;
    rerender(<Create />);
    completeForm();
    fireEvent.click(screen.getByRole("button", { name: "Create market" }));

    expect(screen.getByText(/Market creation submitted:/)).toBeInTheDocument();
    expect(
      screen.queryByText(/Market created successfully/),
    ).not.toBeInTheDocument();
  });
});
