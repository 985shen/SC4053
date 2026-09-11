import "@testing-library/jest-dom/vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { zeroAddress } from "viem";
import { OnchainMarketDetail } from "./onchain-market-detail";

const creator = "0x000000000000000000000000000000000000cafe";
const arbitrator = "0x000000000000000000000000000000000000a11c";
const market = "0x0000000000000000000000000000000000000001";
const token = "0x0000000000000000000000000000000000000002";
const writeContract = vi.fn();
const mockState = vi.hoisted(() => ({
  account: "0x000000000000000000000000000000000000cafe",
  chainId: 11155111,
  contribution: 1n,
  creatorClaimed: false,
  gracePeriod: 60n * 60n,
  marketReadError: false,
  collateralMetadataError: false,
  collateralMetadataLoading: false,
  collateralToken:
    "0x0000000000000000000000000000000000000000" as `0x${string}`,
  allowance: 0n,
  allowanceError: false,
  allowanceLoading: false,
  allowanceRefetch: vi.fn(),
  quoteReady: true,
  queryKey: [] as unknown[],
  resolutionTime: BigInt(Math.floor(Date.now() / 1000) + 7_200),
  shares: 15n * 10n ** 17n,
  status: 1,
  winningOutcome: 0n,
  version: 1n,
  secondaryVolume: 0n,
  signalBasis: 1n,
  reputationFinalized: false,
  finalizedStatusLoading: false,
  finalizedStatusError: false,
  finalizedStatusRefetch: vi.fn(),
  effectiveScoreLoading: false,
  effectiveScoreError: false,
  effectiveScoreRefetch: vi.fn(),
  reputationHistoryLoading: false,
  reputationHistoryError: false,
  reputationHistoryRefetch: vi.fn(),
  reputationMetadataLoading: false,
  reputationMetadataError: false,
  reputationMetadataRefetch: vi.fn(),
  weightedForecastLoading: false,
  weightedForecastError: false,
  weightedForecastRefetch: vi.fn(),
}));

vi.mock("@/lib/contracts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/contracts")>();
  return actual;
});

vi.mock("@/components/v2-order-book", () => ({
  V2OrderBook: () => <p>V2 order book</p>,
}));

vi.mock("@/components/v5-resolution-voting", () => ({
  V5ResolutionVoting: () => <p>V5 resolution voting</p>,
}));

vi.mock("wagmi", () => ({
  useAccount: vi.fn(() => ({
    address: mockState.account,
    chainId: mockState.chainId,
  })),
  useReadContract: vi.fn(({ functionName }: { functionName: string }) => {
    if (functionName === "totalSecondaryVolume") {
      return { data: mockState.secondaryVolume, isError: false };
    }
    if (functionName === "symbol") {
      return { data: "kSGD", isError: false, isLoading: false };
    }
    if (functionName === "allowance") {
      return {
        data: mockState.allowanceLoading ? undefined : mockState.allowance,
        isError: mockState.allowanceError,
        isLoading: mockState.allowanceLoading,
        refetch: mockState.allowanceRefetch,
      };
    }
    if (mockState.version >= 4n) {
      const values: Record<string, unknown> = {
        VERSION: mockState.version,
        topicId:
          "0x1af0b65d7996fb7854a5f9ad28b95c38f8801e8b0a14b7db2a7c353f7f3d161f",
        reputationRegistry: "0x0000000000000000000000000000000000000009",
        reputationWeightedProbabilities: [6n * 10n ** 17n, 4n * 10n ** 17n],
        reputationFinalized: mockState.reputationFinalized,
        topics: [true, "Technology"],
        effectiveScore: 5n * 10n ** 17n,
        reputations: [5n * 10n ** 17n, 1n, 1n, 1n],
        reputationOf: [5n * 10n ** 17n, 5n * 10n ** 18n, 5n, 1n],
        cancellationEligibleAt: mockState.resolutionTime + 2_400n,
      };
      if (
        functionName === "topicId" ||
        functionName === "reputationRegistry" ||
        functionName === "topics"
      ) {
        return {
          data:
            mockState.reputationMetadataLoading ||
            mockState.reputationMetadataError
              ? undefined
              : values[functionName],
          isError: mockState.reputationMetadataError,
          isLoading: mockState.reputationMetadataLoading,
          isSuccess:
            !mockState.reputationMetadataLoading &&
            !mockState.reputationMetadataError,
          refetch: mockState.reputationMetadataRefetch,
        };
      }
      if (functionName === "reputationWeightedProbabilities") {
        return {
          data: mockState.weightedForecastLoading
            ? undefined
            : values[functionName],
          isError: mockState.weightedForecastError,
          isLoading: mockState.weightedForecastLoading,
          refetch: mockState.weightedForecastRefetch,
        };
      }
      if (functionName === "reputationFinalized") {
        return {
          data:
            mockState.finalizedStatusLoading || mockState.finalizedStatusError
              ? undefined
              : mockState.reputationFinalized,
          isError: mockState.finalizedStatusError,
          isLoading: mockState.finalizedStatusLoading,
          isSuccess:
            !mockState.finalizedStatusLoading &&
            !mockState.finalizedStatusError,
          refetch: mockState.finalizedStatusRefetch,
        };
      }
      if (functionName === "effectiveScore") {
        return {
          data:
            mockState.effectiveScoreLoading || mockState.effectiveScoreError
              ? undefined
              : values[functionName],
          isError: mockState.effectiveScoreError,
          isLoading: mockState.effectiveScoreLoading,
          isSuccess:
            !mockState.effectiveScoreLoading && !mockState.effectiveScoreError,
          refetch: mockState.effectiveScoreRefetch,
        };
      }
      if (functionName === "reputations") {
        return {
          data:
            mockState.reputationHistoryLoading ||
            mockState.reputationHistoryError
              ? undefined
              : values[functionName],
          isError: mockState.reputationHistoryError,
          isLoading: mockState.reputationHistoryLoading,
          isSuccess:
            !mockState.reputationHistoryLoading &&
            !mockState.reputationHistoryError,
          refetch: mockState.reputationHistoryRefetch,
        };
      }
      return {
        data: values[functionName],
        isError: false,
        isLoading: false,
        isSuccess: true,
        refetch: vi.fn(),
      };
    }
    return mockState.version >= 2n
      ? { data: mockState.version, isError: false }
      : { data: undefined, isError: true };
  }),
  useReadContracts: vi.fn(
    ({ contracts }: { contracts: { functionName?: string }[] }) =>
      contracts[0]?.functionName === "signalBasis"
        ? {
            data: contracts.map(() => ({
              status: "success",
              result: mockState.signalBasis,
            })),
            refetch: vi.fn(),
          }
        : contracts.length === 2 && mockState.version >= 3n
          ? {
              data: mockState.collateralMetadataLoading
                ? undefined
                : mockState.collateralMetadataError
                  ? [{ status: "failure" }, { result: 6 }]
                  : [
                      { status: "success", result: mockState.collateralToken },
                      {
                        status: "success",
                        result:
                          mockState.collateralToken === zeroAddress ? 18 : 6,
                      },
                    ],
              isError: mockState.collateralMetadataError,
              isLoading: mockState.collateralMetadataLoading,
              refetch: vi.fn(),
            }
          : contracts.length === 1
            ? {
                data: [{ result: 1n }],
                isLoading: !mockState.quoteReady,
                isSuccess: mockState.quoteReady,
                refetch: vi.fn(),
              }
            : contracts.length === 3 || contracts.length === 5
              ? {
                  data: [
                    { result: mockState.shares },
                    { result: 0n },
                    { result: mockState.contribution },
                    ...(contracts.length === 5
                      ? [{ result: 0n }, { result: 0n }]
                      : []),
                  ],
                  refetch: vi.fn(),
                }
              : {
                  data: stateData(),
                  isError: mockState.marketReadError,
                  isLoading: false,
                  refetch: vi.fn(),
                },
  ),
  useWaitForTransactionReceipt: vi.fn(() => ({ isSuccess: false })),
  usePublicClient: vi.fn(() => ({ getContractEvents: vi.fn() })),
  useWatchContractEvent: vi.fn(),
  useWriteContract: vi.fn(() => ({
    data: undefined,
    error: undefined,
    isPending: false,
    writeContract,
  })),
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: vi.fn(({ queryKey }: { queryKey: unknown[] }) => {
    mockState.queryKey = queryKey;
    return {
      data: [
        {
          args: {
            buyer: "0x000000000000000000000000000000000000b0b0",
            outcome: 0n,
            collateral: 1n * 10n ** 18n,
            shares: 15n * 10n ** 17n,
          },
          transactionHash:
            "0x1111111111111111111111111111111111111111111111111111111111111111",
          logIndex: 0,
        },
      ],
      isLoading: false,
      isError: false,
      isSuccess: true,
      refetch: vi.fn(),
    };
  }),
}));

function stateData() {
  if (mockState.marketReadError) {
    return [{ status: "failure", error: new Error("RPC failed") }];
  }
  return [
    { result: "Will this test pass?" },
    { result: "Resolves Yes when the test passes." },
    { result: ["Yes", "No"] },
    { result: BigInt(Math.floor(Date.now() / 1000) + 3_600) },
    { result: mockState.resolutionTime },
    { result: arbitrator },
    { result: creator },
    { result: mockState.status },
    { result: mockState.winningOutcome },
    { result: mockState.creatorClaimed },
    { result: mockState.gracePeriod },
    { result: 2n * 10n ** 18n },
    { result: 1n * 10n ** 18n },
    { result: 2n },
    { result: [60n * 10n ** 16n, 40n * 10n ** 16n] },
  ];
}

describe("OnchainMarketDetail settlement", () => {
  beforeEach(() => {
    mockState.account = creator;
    mockState.chainId = 11155111;
    mockState.contribution = 1n;
    mockState.creatorClaimed = false;
    mockState.gracePeriod = 60n * 60n;
    mockState.marketReadError = false;
    mockState.collateralMetadataError = false;
    mockState.collateralMetadataLoading = false;
    mockState.collateralToken = zeroAddress;
    mockState.allowance = 0n;
    mockState.allowanceError = false;
    mockState.allowanceLoading = false;
    mockState.allowanceRefetch.mockClear();
    mockState.quoteReady = true;
    mockState.queryKey = [];
    mockState.resolutionTime = BigInt(Math.floor(Date.now() / 1000) + 7_200);
    mockState.shares = 15n * 10n ** 17n;
    mockState.status = 1;
    mockState.winningOutcome = 0n;
    mockState.version = 1n;
    mockState.secondaryVolume = 0n;
    mockState.signalBasis = 1n;
    mockState.reputationFinalized = false;
    mockState.finalizedStatusLoading = false;
    mockState.finalizedStatusError = false;
    mockState.finalizedStatusRefetch.mockClear();
    mockState.effectiveScoreLoading = false;
    mockState.effectiveScoreError = false;
    mockState.effectiveScoreRefetch.mockClear();
    mockState.reputationHistoryLoading = false;
    mockState.reputationHistoryError = false;
    mockState.reputationHistoryRefetch.mockClear();
    mockState.reputationMetadataLoading = false;
    mockState.reputationMetadataError = false;
    mockState.reputationMetadataRefetch.mockClear();
    mockState.weightedForecastLoading = false;
    mockState.weightedForecastError = false;
    mockState.weightedForecastRefetch.mockClear();
    writeContract.mockClear();
  });

  it("detects a V2 contract without a version query parameter", () => {
    mockState.version = 2n;
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText("V2 order book")).toBeInTheDocument();
    expect(screen.getByText(/V2 · Resolved/)).toBeInTheDocument();
  });

  it("detects V7 and renders accelerated voting without arbitrator resolution", () => {
    mockState.version = 7n;
    mockState.status = 0;
    mockState.resolutionTime = BigInt(Math.floor(Date.now() / 1000) - 1);
    mockState.account = arbitrator;
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText(/V7 · Open/)).toBeInTheDocument();
    expect(screen.getByText("V5 resolution voting")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Resolve selected outcome" }),
    ).not.toBeInTheDocument();
  });

  it("uses one result-row layout and outcome-aware bar colors", () => {
    mockState.version = 7n;
    render(<OnchainMarketDetail address={market} />);

    const outcomes = screen.getByLabelText("Market outcome probabilities");
    const forecast = screen.getByLabelText(
      "Reputation-weighted forecast signal",
    );
    const outcomeRows = outcomes.querySelectorAll(".chartRow.resultRow");
    const forecastRows = forecast.querySelectorAll(".chartRow.resultRow");
    expect(outcomeRows).toHaveLength(2);
    expect(forecastRows).toHaveLength(2);
    expect(outcomes.querySelector(".dot")).not.toBeInTheDocument();
    expect(forecastRows[0]).toHaveTextContent("Yes60.00%");
    expect(outcomeRows[0]?.querySelector(".bar i")).not.toHaveClass(
      "noOutcome",
    );
    expect(outcomeRows[1]?.querySelector(".bar i")).toHaveClass("noOutcome");
    expect(forecastRows[1]?.querySelector(".bar i")).toHaveClass("noOutcome");
  });

  it("detects V6 and renders accelerated voting without arbitrator resolution", () => {
    mockState.version = 6n;
    mockState.status = 0;
    mockState.resolutionTime = BigInt(Math.floor(Date.now() / 1000) - 1);
    mockState.account = arbitrator;
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText(/V6 · Open/)).toBeInTheDocument();
    expect(screen.getByText("V5 resolution voting")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Resolve selected outcome" }),
    ).not.toBeInTheDocument();
  });

  it("only offers V4 reputation finalization to wallets with signal basis", () => {
    mockState.version = 4n;
    mockState.account = "0x000000000000000000000000000000000000b0b0";
    render(<OnchainMarketDetail address={market} />);

    expect(
      screen.getByRole("button", { name: "Finalize my topic reputation" }),
    ).toBeEnabled();

    cleanup();
    mockState.signalBasis = 0n;
    render(<OnchainMarketDetail address={market} />);
    expect(
      screen.queryByRole("button", { name: "Finalize my topic reputation" }),
    ).not.toBeInTheDocument();
  });

  it("does not present an unavailable V4 forecast as zero probabilities", () => {
    mockState.version = 4n;
    mockState.weightedForecastLoading = true;
    render(<OnchainMarketDetail address={market} />);

    expect(
      screen.getByText("Loading reputation-weighted forecast…"),
    ).toBeInTheDocument();
    expect(screen.queryByText("0.00%")).not.toBeInTheDocument();

    cleanup();
    mockState.weightedForecastLoading = false;
    mockState.weightedForecastError = true;
    render(<OnchainMarketDetail address={market} />);
    expect(
      screen.getByText("Unable to load the reputation-weighted forecast."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry forecast" }));
    expect(mockState.weightedForecastRefetch).toHaveBeenCalledOnce();
  });

  it("waits for finalization status before offering the V4 action", () => {
    mockState.version = 4n;
    mockState.account = "0x000000000000000000000000000000000000b0b0";
    mockState.finalizedStatusLoading = true;
    render(<OnchainMarketDetail address={market} />);
    expect(
      screen.queryByRole("button", { name: "Finalize my topic reputation" }),
    ).not.toBeInTheDocument();

    cleanup();
    mockState.finalizedStatusLoading = false;
    mockState.finalizedStatusError = true;
    render(<OnchainMarketDetail address={market} />);
    expect(
      screen.getByText("Unable to verify your reputation finalization status."),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Retry finalization status" }),
    );
    expect(mockState.finalizedStatusRefetch).toHaveBeenCalledOnce();
  });

  it("does not report a failed topic score read as neutral", () => {
    mockState.version = 4n;
    mockState.effectiveScoreError = true;
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.queryByText("50% neutral")).not.toBeInTheDocument();
    expect(
      screen.getByText("Unable to load your topic reputation score."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry score" }));
    expect(mockState.effectiveScoreRefetch).toHaveBeenCalledOnce();
  });

  it("surfaces retryable V4 topic metadata failures", () => {
    mockState.version = 4n;
    mockState.reputationMetadataError = true;
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText(/Topic unavailable/)).toBeInTheDocument();
    expect(
      screen.getByText("Unable to load this market's topic metadata."),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Retry topic metadata" }),
    );
    expect(mockState.reputationMetadataRefetch).toHaveBeenCalled();
  });

  it("does not report unavailable reputation history as zero", () => {
    mockState.version = 4n;
    mockState.reputationHistoryError = true;
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getAllByText("Unavailable")).not.toHaveLength(0);
    expect(screen.queryByText(/0 · developing/)).not.toBeInTheDocument();
    expect(
      screen.getByText("Unable to load your reputation history."),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Retry reputation history" }),
    );
    expect(mockState.reputationHistoryRefetch).toHaveBeenCalledOnce();
  });

  it("uses a serializable bet-history query key", () => {
    render(<OnchainMarketDetail address={market} />);

    expect(mockState.queryKey).toEqual(["market-bets", market, "2"]);
  });

  it("labels seven-day and one-hour V1 deployments separately", () => {
    const { rerender } = render(<OnchainMarketDetail address={market} />);
    expect(screen.getByText(/V1.2 · Resolved/)).toBeInTheDocument();

    mockState.gracePeriod = 7n * 24n * 60n * 60n;
    rerender(<OnchainMarketDetail address={market} />);
    expect(screen.getByText(/V1.1 · Resolved/)).toBeInTheDocument();
  });

  it("preserves a configured V2 hint during a transient version-read failure", () => {
    mockState.version = 1n;
    render(<OnchainMarketDetail address={market} version="v2" />);

    expect(screen.getByText("V2 order book")).toBeInTheDocument();
    expect(screen.getByText(/V2 · Resolved/)).toBeInTheDocument();
  });

  it("keeps V3 trading unavailable while collateral metadata loads", () => {
    mockState.version = 3n;
    mockState.status = 0;
    mockState.collateralMetadataLoading = true;
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText("Loading market collateral…")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Buy shares" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("V2 order book")).not.toBeInTheDocument();
  });

  it("shows a retryable error when V3 collateral metadata fails", () => {
    mockState.version = 3n;
    mockState.collateralMetadataError = true;
    render(<OnchainMarketDetail address={market} />);

    expect(
      screen.getByText("Unable to load this market's collateral from Sepolia."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
  });

  it("keeps token trades disabled while the allowance is loading", () => {
    mockState.version = 3n;
    mockState.status = 0;
    mockState.collateralToken = token;
    mockState.allowanceLoading = true;
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText("Loading token allowance…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buy shares" })).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Approve kSGD" }),
    ).not.toBeInTheDocument();
  });

  it("shows a retryable error when the token allowance read fails", () => {
    mockState.version = 3n;
    mockState.status = 0;
    mockState.collateralToken = token;
    mockState.allowanceError = true;
    render(<OnchainMarketDetail address={market} />);

    expect(
      screen.getByText("Unable to load your token allowance."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buy shares" })).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Approve kSGD" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry allowance" }));
    expect(mockState.allowanceRefetch).toHaveBeenCalledOnce();
  });

  it("includes V2 secondary fills in displayed trading volume", () => {
    mockState.version = 2n;
    mockState.secondaryVolume = 5n * 10n ** 17n;
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText("1.5 ETH")).toBeInTheDocument();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("disables purchases until the current quote succeeds", () => {
    mockState.quoteReady = false;
    mockState.status = 0;
    render(<OnchainMarketDetail address={market} />);

    expect(
      screen.getByRole("button", { name: "Loading quote…" }),
    ).toBeDisabled();
  });

  it("shows a retryable error instead of loading forever", () => {
    mockState.marketReadError = true;
    render(<OnchainMarketDetail address={market} />);

    expect(
      screen.getByText("Unable to load this market from Sepolia."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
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
      chainId: 11155111,
    });
  });

  it("shows live volume, bet count, and connected-wallet positions", () => {
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText("Trading volume")).toBeInTheDocument();
    expect(screen.getByText("Total bets")).toBeInTheDocument();
    expect(screen.getByText("YOUR SHARES")).toBeInTheDocument();
    expect(screen.getByText("1.5")).toBeInTheDocument();
  });

  it("shows the market-wide on-chain bet history", () => {
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText("MARKET BET HISTORY")).toBeInTheDocument();
    expect(screen.getAllByText("1 ETH")).toHaveLength(2);
    expect(screen.getByText("1.5 shares")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View transaction" }),
    ).toHaveAttribute(
      "href",
      expect.stringContaining("sepolia.etherscan.io/tx"),
    );
  });

  it("blocks writes while the connected wallet is outside Sepolia", () => {
    mockState.chainId = 1;
    mockState.status = 0;
    render(<OnchainMarketDetail address={market} />);

    expect(
      screen.getByText(
        "Switch your wallet to Sepolia before submitting a transaction.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buy shares" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Buy shares" }));
    expect(writeContract).not.toHaveBeenCalled();
  });

  it("shows the winning outcome and only claimable settlement actions", () => {
    render(<OnchainMarketDetail address={market} />);

    expect(screen.getByText("Winning outcome:")).toHaveTextContent("Yes");
    expect(
      screen.getByRole("button", { name: "Claim winning payout" }),
    ).toBeEnabled();

    cleanup();
    mockState.shares = 0n;
    mockState.creatorClaimed = true;
    render(<OnchainMarketDetail address={market} />);
    expect(screen.queryByRole("button", { name: /Claim/ })).toBeNull();
    expect(
      screen.getByText("No settlement funds are available for this wallet."),
    ).toBeInTheDocument();
  });

  it("gates resolution and cancellation by their timestamps", () => {
    mockState.account = arbitrator;
    mockState.status = 0;
    render(<OnchainMarketDetail address={market} />);
    expect(screen.queryByRole("button", { name: /Resolve/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Cancel/ })).toBeNull();

    cleanup();
    mockState.resolutionTime = BigInt(Math.floor(Date.now() / 1000) - 1);
    render(<OnchainMarketDetail address={market} />);
    expect(
      screen.getByRole("button", { name: "Resolve selected outcome" }),
    ).toBeEnabled();
    expect(screen.queryByRole("button", { name: /Cancel/ })).toBeNull();

    cleanup();
    mockState.resolutionTime = BigInt(
      Math.floor(Date.now() / 1000) - 60 * 60 - 1,
    );
    render(<OnchainMarketDetail address={market} />);
    expect(
      screen.getByRole("button", { name: "Cancel unresolved market" }),
    ).toBeEnabled();
  });

  it("updates lifecycle actions when a time boundary passes", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-19T08:00:00Z"));
    mockState.account = arbitrator;
    mockState.status = 0;
    mockState.resolutionTime = BigInt(Math.floor(Date.now() / 1000) + 1);
    render(<OnchainMarketDetail address={market} />);

    expect(screen.queryByRole("button", { name: /Resolve/ })).toBeNull();
    act(() => vi.advanceTimersByTime(1_100));
    expect(
      screen.getByRole("button", { name: "Resolve selected outcome" }),
    ).toBeEnabled();
  });
});
