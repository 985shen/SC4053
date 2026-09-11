import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { encodeAbiParameters, keccak256 } from "viem";
import { v5MarketAbi, v6MarketAbi, v7MarketAbi } from "@/lib/contracts";
import { V5ResolutionVoting } from "./v5-resolution-voting";

const market = "0x0000000000000000000000000000000000000001";
const voter = "0x00000000000000000000000000000000000000b0";
const arbitrator = "0x000000000000000000000000000000000000a11c";
const resolutionTime = 1_000n;
const salt = `0x${"11".repeat(32)}` as const;
const writeContract = vi.fn();
const refetch = vi.fn();
const state = vi.hoisted(() => ({
  account: "0x00000000000000000000000000000000000000b0",
  chainId: 11155111,
  commitPeriod: 100n,
  revealPeriod: 100n,
  disputePeriod: 100n,
  talliedAt: 0n,
  disputed: false,
  proposedOutcome: 0n,
  participation: 0n,
  commitment: `0x${"00".repeat(32)}`,
  revealed: false,
  receiptSuccess: false,
  voteWeights: [1_300_000_000_000n, 0n],
}));

vi.mock("wagmi", () => ({
  useAccount: () => ({ address: state.account, chainId: state.chainId }),
  useWriteContract: () => ({
    data: undefined,
    error: undefined,
    isPending: false,
    writeContract,
  }),
  useWaitForTransactionReceipt: () => ({ isSuccess: state.receiptSuccess }),
  useReadContracts: ({
    contracts,
  }: {
    contracts: { functionName: string }[];
  }) => {
    const first = contracts[0]?.functionName;
    if (first === "COMMIT_PERIOD") {
      return {
        data: [
          state.commitPeriod,
          state.revealPeriod,
          state.disputePeriod,
          state.talliedAt,
          state.disputed,
          state.proposedOutcome,
          state.participation,
        ].map((result) => ({ result })),
        refetch,
      };
    }
    if (first === "voteCommitments") {
      return {
        data: [{ result: state.commitment }, { result: state.revealed }],
        refetch,
      };
    }
    if (first === "outcomeVoteWeights") {
      return {
        data: state.voteWeights.map((result) => ({ result })),
        refetch,
      };
    }
    return {
      data: contracts.map(() => ({ result: 0n })),
      refetch,
    };
  },
}));

function renderVoting(status = 0, version: "v5" | "v6" | "v7" = "v5") {
  return render(
    <V5ResolutionVoting
      address={market}
      outcomes={["Yes", "No"]}
      resolutionTime={resolutionTime}
      status={status}
      arbitrator={arbitrator}
      version={version}
    />,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(Number(resolutionTime) * 1_000);
  writeContract.mockClear();
  refetch.mockClear();
  state.account = voter;
  state.chainId = 11155111;
  state.talliedAt = 0n;
  state.disputed = false;
  state.commitment = `0x${"00".repeat(32)}`;
  state.revealed = false;
  state.receiptSuccess = false;
  state.voteWeights = [1_300_000_000_000n, 0n];
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("V5ResolutionVoting", () => {
  it("uses the shared result layout for labels and large vote weights", () => {
    renderVoting(1, "v7");

    const voting = screen.getByLabelText(
      "Reputation-weighted resolution voting",
    );
    const rows = voting.querySelectorAll(".chartRow.resultRow");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.children).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("Yes1300000000000");
    expect(rows[1]).toHaveTextContent("No0");
  });

  it("selects the independently versioned ABI for each market", () => {
    const v5 = renderVoting();
    fireEvent.change(screen.getByLabelText(/Private vote salt/), {
      target: { value: salt },
    });
    fireEvent.click(screen.getByRole("button", { name: "Commit secret vote" }));
    expect(writeContract.mock.calls.at(-1)?.[0].abi).toBe(v5MarketAbi);

    v5.unmount();
    renderVoting(0, "v6");
    fireEvent.change(screen.getByLabelText(/Private vote salt/), {
      target: { value: salt },
    });
    fireEvent.click(screen.getByRole("button", { name: "Commit secret vote" }));
    expect(writeContract.mock.calls.at(-1)?.[0].abi).toBe(v6MarketAbi);
    expect(v6MarketAbi).not.toBe(v5MarketAbi);
  });

  it("computes and submits a domain-separated commitment", () => {
    renderVoting();
    fireEvent.change(screen.getByLabelText(/Private vote salt/), {
      target: { value: salt },
    });
    fireEvent.change(screen.getByLabelText("Vote outcome"), {
      target: { value: "1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Commit secret vote" }));

    const commitment = keccak256(
      encodeAbiParameters(
        [
          { type: "address" },
          { type: "address" },
          { type: "uint256" },
          { type: "bytes32" },
        ],
        [market, voter, 1n, salt],
      ),
    );
    expect(writeContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: market,
        functionName: "commitVote",
        args: [commitment],
        chainId: 11155111,
      }),
    );
  });

  it("reveals only with a valid salt and disables an already revealed vote", () => {
    vi.setSystemTime(Number(resolutionTime + state.commitPeriod) * 1_000);
    const view = renderVoting();
    expect(screen.getByRole("button", { name: "Reveal vote" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Private vote salt/), {
      target: { value: salt },
    });
    fireEvent.click(screen.getByRole("button", { name: "Reveal vote" }));
    expect(writeContract).toHaveBeenCalledWith(
      expect.objectContaining({ functionName: "revealVote", args: [0n, salt] }),
    );

    state.revealed = true;
    view.rerender(
      <V5ResolutionVoting
        address={market}
        outcomes={["Yes", "No"]}
        resolutionTime={resolutionTime}
        status={0}
        arbitrator={arbitrator}
        version="v5"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Vote revealed" }),
    ).toBeDisabled();
  });

  it("blocks writes from the wrong network", () => {
    state.chainId = 1;
    renderVoting();
    fireEvent.change(screen.getByLabelText(/Private vote salt/), {
      target: { value: salt },
    });
    fireEvent.click(screen.getByRole("button", { name: "Commit secret vote" }));
    expect(writeContract).not.toHaveBeenCalled();
  });

  it("shows dispute and arbitrator controls only to the appropriate account", () => {
    state.talliedAt = 1_200n;
    state.revealed = true;
    vi.setSystemTime(1_250_000);
    const view = renderVoting();
    expect(
      screen.getByRole("button", { name: "Dispute result" }),
    ).toBeEnabled();

    state.disputed = true;
    state.account = voter;
    view.rerender(
      <V5ResolutionVoting
        address={market}
        outcomes={["Yes", "No"]}
        resolutionTime={resolutionTime}
        status={0}
        arbitrator={arbitrator}
        version="v5"
      />,
    );
    expect(
      screen.queryByRole("button", { name: /Resolve dispute/ }),
    ).toBeNull();

    state.account = arbitrator;
    view.rerender(
      <V5ResolutionVoting
        address={market}
        outcomes={["Yes", "No"]}
        resolutionTime={resolutionTime}
        status={0}
        arbitrator={arbitrator}
        version="v5"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Resolve dispute as arbitrator" }),
    ).toBeEnabled();
  });

  it("refetches all voting state after confirmation", () => {
    state.receiptSuccess = true;
    renderVoting();
    expect(refetch).toHaveBeenCalledTimes(3);
  });
});

// V7 retains the voting ABI in a separately versioned contract.
describe("V7 resolution voting", () => {
  it("routes commits through the V7 ABI", () => {
    renderVoting(0, "v7");
    fireEvent.change(screen.getByLabelText(/Private vote salt/), {
      target: { value: `0x${"22".repeat(32)}` },
    });
    fireEvent.click(screen.getByRole("button", { name: "Commit secret vote" }));
    expect(writeContract.mock.calls.at(-1)?.[0].abi).toBe(v7MarketAbi);
  });
});
