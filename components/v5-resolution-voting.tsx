"use client";

import { useEffect, useMemo, useState } from "react";
import {
  encodeAbiParameters,
  isHex,
  keccak256,
  type Address,
  type Hex,
} from "viem";
import {
  useAccount,
  useReadContracts,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { v5MarketAbi, v6MarketAbi, v7MarketAbi } from "@/lib/contracts";

export function V5ResolutionVoting({
  address,
  outcomes,
  resolutionTime,
  status,
  arbitrator,
  version,
}: {
  address: Address;
  outcomes: string[];
  resolutionTime: bigint;
  status: number;
  arbitrator?: Address;
  version: "v5" | "v6" | "v7";
}) {
  const votingMarketAbi =
    version === "v7"
      ? v7MarketAbi
      : version === "v6"
        ? v6MarketAbi
        : v5MarketAbi;
  const { address: account, chainId } = useAccount();
  const [outcome, setOutcome] = useState(0);
  const [salt, setSalt] = useState<Hex | "">("");
  const [now, setNow] = useState(() => Date.now());
  const { data: hash, error, isPending, writeContract } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });
  const reads = useReadContracts({
    contracts: [
      { address, abi: votingMarketAbi, functionName: "COMMIT_PERIOD" },
      { address, abi: votingMarketAbi, functionName: "REVEAL_PERIOD" },
      { address, abi: votingMarketAbi, functionName: "DISPUTE_PERIOD" },
      { address, abi: votingMarketAbi, functionName: "voteTalliedAt" },
      { address, abi: votingMarketAbi, functionName: "voteDisputed" },
      { address, abi: votingMarketAbi, functionName: "proposedOutcome" },
      {
        address,
        abi: votingMarketAbi,
        functionName: "totalRevealedVoteWeight",
      },
    ],
    query: { refetchInterval: 5_000 },
  });
  const voterReads = useReadContracts({
    contracts: account
      ? [
          {
            address,
            abi: votingMarketAbi,
            functionName: "voteCommitments",
            args: [account],
          },
          {
            address,
            abi: votingMarketAbi,
            functionName: "voteRevealed",
            args: [account],
          },
        ]
      : [],
    query: { refetchInterval: 5_000 },
  });
  const weightReads = useReadContracts({
    contracts: outcomes.map((_, index) => ({
      address,
      abi: votingMarketAbi,
      functionName: "outcomeVoteWeights" as const,
      args: [BigInt(index)] as const,
    })),
    query: { refetchInterval: 5_000 },
  });
  const values = reads.data?.map((result) => result.result);
  const refetchVotingState = reads.refetch;
  const refetchVoterState = voterReads.refetch;
  const refetchWeights = weightReads.refetch;
  const commitPeriod = (values?.[0] as bigint | undefined) ?? 0n;
  const revealPeriod = (values?.[1] as bigint | undefined) ?? 0n;
  const disputePeriod = (values?.[2] as bigint | undefined) ?? 0n;
  const talliedAt = (values?.[3] as bigint | undefined) ?? 0n;
  const disputed = Boolean(values?.[4]);
  const proposed = Number((values?.[5] as bigint | undefined) ?? 0n);
  const participation = (values?.[6] as bigint | undefined) ?? 0n;
  const commitment = voterReads.data?.[0]?.result as Hex | undefined;
  const revealed = Boolean(voterReads.data?.[1]?.result);
  const weights = outcomes.map(
    (_, index) =>
      (weightReads.data?.[index]?.result as bigint | undefined) ?? 0n,
  );
  const commitEnd = resolutionTime + commitPeriod;
  const revealEnd = commitEnd + revealPeriod;
  const disputeEnd = talliedAt + disputePeriod;
  const nowSeconds = BigInt(Math.floor(now / 1000));
  const phase =
    status !== 0
      ? "complete"
      : nowSeconds < resolutionTime
        ? "waiting"
        : nowSeconds < commitEnd
          ? "commit"
          : nowSeconds < revealEnd
            ? "reveal"
            : talliedAt === 0n
              ? "tally"
              : disputed
                ? "disputed"
                : nowSeconds < disputeEnd
                  ? "challenge"
                  : "finalize";
  const validSalt = salt.length === 66 && isHex(salt);
  const computedCommitment = useMemo(
    () =>
      account && validSalt
        ? keccak256(
            encodeAbiParameters(
              [
                { type: "address" },
                { type: "address" },
                { type: "uint256" },
                { type: "bytes32" },
              ],
              [address, account, BigInt(outcome), salt as Hex],
            ),
          )
        : undefined,
    [account, address, outcome, salt, validSalt],
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (receipt.isSuccess) {
      void refetchVotingState();
      void refetchVoterState();
      void refetchWeights();
    }
  }, [
    receipt.isSuccess,
    refetchVotingState,
    refetchVoterState,
    refetchWeights,
  ]);

  function submit(
    functionName:
      | "commitVote"
      | "revealVote"
      | "tallyVotes"
      | "disputeVoteResult"
      | "finalizeVoteResult"
      | "resolveDispute",
  ) {
    if (!account || chainId !== sepolia.id) return;
    const args =
      functionName === "commitVote"
        ? ([computedCommitment!] as const)
        : functionName === "revealVote"
          ? ([BigInt(outcome), salt as Hex] as const)
          : functionName === "resolveDispute"
            ? ([BigInt(outcome)] as const)
            : undefined;
    writeContract({
      address,
      abi: votingMarketAbi,
      functionName,
      args: args as never,
      chainId: sepolia.id,
    });
  }

  return (
    <div className="chart" aria-label="Reputation-weighted resolution voting">
      <p>REPUTATION-WEIGHTED RESOLUTION VOTE · {phase.toUpperCase()}</p>
      <p className="fine">
        Established topic forecasters with net exposure commit a secret vote,
        then reveal it. Reputation and stake set vote weight; each voter is
        capped at 20%, and 30% quorum is required.
      </p>
      {reads.isError && (
        <p className="formMessage error">Unable to load voting state.</p>
      )}
      {outcomes.map((name, index) => (
        <div className="chartRow resultRow" key={name}>
          <b className="resultLabel">{name}</b>
          <span aria-hidden="true" />
          <strong>{weights[index].toString()}</strong>
        </div>
      ))}
      <p className="fine">Total revealed weight: {participation.toString()}</p>
      {talliedAt > 0n && (
        <p>
          Proposed outcome: <b>{outcomes[proposed]}</b>
          {disputed ? " · disputed" : ""}
        </p>
      )}
      {(phase === "commit" || phase === "reveal" || phase === "disputed") && (
        <label>
          Vote outcome
          <select
            value={outcome}
            onChange={(event) => setOutcome(Number(event.target.value))}
          >
            {outcomes.map((name, index) => (
              <option value={index} key={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {(phase === "commit" || phase === "reveal") && (
        <label>
          Private vote salt (32-byte hex; preserve it until reveal)
          <input
            value={salt}
            onChange={(event) => setSalt(event.target.value as Hex)}
            placeholder="0x…"
          />
        </label>
      )}
      {phase === "commit" && (
        <button
          className="add"
          disabled={!computedCommitment || isPending}
          onClick={() => submit("commitVote")}
        >
          {commitment && commitment !== `0x${"0".repeat(64)}`
            ? "Replace vote commitment"
            : "Commit secret vote"}
        </button>
      )}
      {phase === "reveal" && (
        <button
          className="add"
          disabled={!validSalt || revealed || isPending}
          onClick={() => submit("revealVote")}
        >
          {revealed ? "Vote revealed" : "Reveal vote"}
        </button>
      )}
      {phase === "tally" && (
        <button
          className="add"
          disabled={isPending}
          onClick={() => submit("tallyVotes")}
        >
          Tally votes
        </button>
      )}
      {phase === "challenge" && !revealed && (
        <p className="fine">
          Only a voter who revealed may dispute the provisional result.
        </p>
      )}
      {phase === "challenge" && revealed && (
        <button
          className="add"
          disabled={isPending}
          onClick={() => submit("disputeVoteResult")}
        >
          Dispute result
        </button>
      )}
      {phase === "finalize" && (
        <button
          className="add"
          disabled={isPending}
          onClick={() => submit("finalizeVoteResult")}
        >
          Finalize voted result
        </button>
      )}
      {phase === "disputed" &&
        account?.toLowerCase() === arbitrator?.toLowerCase() && (
          <button
            className="add"
            disabled={isPending}
            onClick={() => submit("resolveDispute")}
          >
            Resolve dispute as arbitrator
          </button>
        )}
      {error && <p className="formMessage error">{error.message}</p>}
      {receipt.isSuccess && (
        <p className="formMessage success">Voting transaction confirmed.</p>
      )}
    </div>
  );
}
