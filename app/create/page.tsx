"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  isAddress,
  keccak256,
  parseEther,
  parseUnits,
  stringToBytes,
  zeroAddress,
  type Address,
} from "viem";
import {
  useAccount,
  useReadContract,
  useReadContracts,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { WalletButton } from "@/components/wallet-button";
import {
  factoryAbi,
  factoryAddress,
  factoryConfigurationError,
  erc20Abi,
  reputationRegistryAbi,
  v3FactoryAbi,
  v3FactoryAddress,
  v4FactoryAbi,
  v4FactoryAddress,
  v5FactoryAbi,
  v5FactoryAddress,
  v7FactoryAbi,
  v7FactoryAddress,
  v2FactoryAddress,
} from "@/lib/contracts";

const V4_TOPICS = ["politics", "sports", "economics", "technology"].map(
  (name) => ({
    name,
    id: keccak256(stringToBytes(name)),
    label: `${name[0].toUpperCase()}${name.slice(1)}`,
  }),
);

export default function Create() {
  const { address: account, chainId, isConnected } = useAccount();
  const { error, isPending, writeContract } = useWriteContract();
  const [outcomes, setOutcomes] = useState(["Yes", "No"]);
  const [validationError, setValidationError] = useState<string>();
  const [collateralToken, setCollateralToken] = useState<Address>(zeroAddress);
  const [liquidityAmount, setLiquidityAmount] = useState("0.1");
  const [topic, setTopic] = useState("technology");
  const [pendingKind, setPendingKind] = useState<"approval" | "creation">();
  const [submittedTransaction, setSubmittedTransaction] = useState<{
    hash: `0x${string}`;
    kind: "approval" | "creation";
  }>();
  const receipt = useWaitForTransactionReceipt({
    hash: submittedTransaction?.hash,
  });
  const isSepolia = chainId === sepolia.id;
  const creationFactory =
    v7FactoryAddress ??
    v5FactoryAddress ??
    v4FactoryAddress ??
    v3FactoryAddress ??
    v2FactoryAddress ??
    factoryAddress;
  const collateralFactory =
    v7FactoryAddress ??
    v5FactoryAddress ??
    v4FactoryAddress ??
    v3FactoryAddress;
  const reputationFactory =
    v7FactoryAddress ?? v5FactoryAddress ?? v4FactoryAddress;
  const reputationFactoryAbi = v7FactoryAddress
    ? v7FactoryAbi
    : v5FactoryAddress
      ? v5FactoryAbi
      : v4FactoryAbi;
  const collateralFactoryAbi = v7FactoryAddress
    ? v7FactoryAbi
    : v5FactoryAddress
      ? v5FactoryAbi
      : v4FactoryAddress
        ? v4FactoryAbi
        : v3FactoryAbi;
  const creationVersion = v7FactoryAddress
    ? "V7"
    : v5FactoryAddress
      ? "V5"
      : v4FactoryAddress
        ? "V4"
        : v3FactoryAddress
          ? "V3"
          : v2FactoryAddress
            ? "V2"
            : "the configured V1 factory";
  const knownTokens = useReadContract({
    address: collateralFactory,
    abi: collateralFactoryAbi,
    functionName: "allKnownTokens",
    query: { enabled: Boolean(collateralFactory) },
  });
  const registry = useReadContract({
    address: reputationFactory,
    abi: reputationFactoryAbi,
    functionName: "reputationRegistry",
    query: {
      enabled: Boolean(
        v7FactoryAddress || v5FactoryAddress || v4FactoryAddress,
      ),
    },
  });
  const topicDetails = useReadContracts({
    contracts: V4_TOPICS.map(({ id }) => ({
      address: registry.data!,
      abi: reputationRegistryAbi,
      functionName: "topics" as const,
      args: [id] as const,
    })),
    query: {
      enabled: Boolean(
        (v7FactoryAddress || v5FactoryAddress || v4FactoryAddress) &&
          registry.data,
      ),
    },
  });
  const enabledTopics = V4_TOPICS.filter(
    (_, index) =>
      topicDetails.data?.[index]?.status === "success" &&
      topicDetails.data[index].result[0],
  );
  const topicConfigurationLoading = Boolean(
    (v7FactoryAddress || v5FactoryAddress || v4FactoryAddress) &&
      !registry.isError &&
      (registry.isLoading ||
        !registry.data ||
        (!topicDetails.isError &&
          (topicDetails.isLoading || !topicDetails.data))),
  );
  const topicConfigurationFailed = Boolean(
    (v7FactoryAddress || v5FactoryAddress || v4FactoryAddress) &&
      (registry.isError ||
        topicDetails.isError ||
        topicDetails.data?.some((result) => result.status === "failure")),
  );
  const topicConfigurationUnavailable = Boolean(
    (v7FactoryAddress || v5FactoryAddress || v4FactoryAddress) &&
      (topicConfigurationLoading ||
        topicConfigurationFailed ||
        !enabledTopics.length),
  );
  const tokenDetails = useReadContracts({
    contracts: (knownTokens.data ?? []).flatMap((token) => [
      {
        address: collateralFactory!,
        abi: collateralFactoryAbi,
        functionName: "tokenConfigs" as const,
        args: [token] as const,
      },
      { address: token, abi: erc20Abi, functionName: "symbol" as const },
    ]),
    query: { enabled: Boolean(collateralFactory && knownTokens.data?.length) },
  });
  const knownTokensFailed = Boolean(collateralFactory && knownTokens.isError);
  const knownTokensLoading = Boolean(
    collateralFactory &&
      !knownTokensFailed &&
      (knownTokens.isLoading || knownTokens.data === undefined),
  );
  const tokenDetailsFailed = Boolean(
    collateralFactory &&
      knownTokens.data?.length &&
      (tokenDetails.isError ||
        tokenDetails.data?.some((result) => result.status === "failure")),
  );
  const tokenDetailsLoading = Boolean(
    collateralFactory &&
      knownTokens.data?.length &&
      !tokenDetailsFailed &&
      (tokenDetails.isLoading ||
        !tokenDetails.data ||
        tokenDetails.data.length !== knownTokens.data.length * 2),
  );
  const collateralConfigurationLoading =
    knownTokensLoading || tokenDetailsLoading;
  const collateralConfigurationFailed = knownTokensFailed || tokenDetailsFailed;
  const collateralConfigurationUnavailable =
    collateralConfigurationLoading || collateralConfigurationFailed;
  const selectedIndex = (knownTokens.data ?? []).findIndex(
    (token) => token.toLowerCase() === collateralToken.toLowerCase(),
  );
  const selectedConfig =
    selectedIndex >= 0
      ? (tokenDetails.data?.[selectedIndex * 2]?.result as
          | readonly [boolean, number]
          | undefined)
      : undefined;
  const selectedSymbol =
    selectedIndex >= 0
      ? (tokenDetails.data?.[selectedIndex * 2 + 1]?.result as
          | string
          | undefined)
      : "ETH";
  const parsedLiquidity = useMemo(() => {
    try {
      return collateralToken === zeroAddress
        ? parseEther(liquidityAmount)
        : parseUnits(liquidityAmount, Number(selectedConfig?.[1] ?? 18));
    } catch {
      return 0n;
    }
  }, [collateralToken, liquidityAmount, selectedConfig]);
  const allowance = useReadContract({
    address: collateralToken === zeroAddress ? undefined : collateralToken,
    abi: erc20Abi,
    functionName: "allowance",
    args:
      account && collateralFactory ? [account, collateralFactory] : undefined,
    query: {
      enabled: Boolean(
        account && collateralFactory && collateralToken !== zeroAddress,
      ),
    },
  });
  const refetchAllowance = allowance.refetch;
  const needsApproval =
    collateralToken !== zeroAddress &&
    ((allowance.data as bigint | undefined) ?? 0n) < parsedLiquidity;
  useEffect(() => {
    if (receipt.isSuccess) void refetchAllowance();
  }, [receipt.isSuccess, refetchAllowance]);
  useEffect(() => {
    if (
      enabledTopics.length &&
      !enabledTopics.some(({ name }) => name === topic)
    ) {
      setTopic(enabledTopics[0].name);
    }
  }, [enabledTopics, topic]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(undefined);
    if (
      !creationFactory ||
      !account ||
      !isSepolia ||
      collateralConfigurationUnavailable ||
      topicConfigurationUnavailable
    )
      return;
    const data = new FormData(event.currentTarget);
    const arbitrator = String(data.get("arbitrator"));
    const normalizedOutcomes = outcomes.map((outcome) => outcome.trim());
    const closeTime = Math.floor(
      new Date(String(data.get("closeTime"))).getTime() / 1000,
    );
    const resolutionTime = Math.floor(
      new Date(String(data.get("resolutionTime"))).getTime() / 1000,
    );

    if (!isAddress(arbitrator)) {
      setValidationError("Enter a valid arbitrator wallet address.");
      return;
    }
    if (arbitrator.toLowerCase() === account.toLowerCase()) {
      setValidationError(
        "The arbitrator must be independent from the creator.",
      );
      return;
    }
    if (
      normalizedOutcomes.some((outcome) => !outcome) ||
      new Set(normalizedOutcomes).size !== normalizedOutcomes.length
    ) {
      setValidationError("Every outcome must be non-empty and unique.");
      return;
    }
    if (
      !Number.isSafeInteger(closeTime) ||
      !Number.isSafeInteger(resolutionTime) ||
      closeTime <= Math.floor(Date.now() / 1000) ||
      resolutionTime <= closeTime
    ) {
      setValidationError(
        "Choose a future trading deadline and a later resolution date.",
      );
      return;
    }

    let liquidity: bigint;
    try {
      liquidity =
        collateralToken === zeroAddress
          ? parseEther(String(data.get("liquidity")))
          : parseUnits(
              String(data.get("liquidity")),
              Number(selectedConfig?.[1] ?? 18),
            );
    } catch {
      setValidationError("Enter a valid initial liquidity amount.");
      return;
    }
    if (liquidity <= 0n) {
      setValidationError("Initial liquidity must be greater than zero.");
      return;
    }
    if (needsApproval) {
      setValidationError(
        `Approve ${selectedSymbol ?? "the token"} before creating the market.`,
      );
      return;
    }

    const commonArgs = [
      String(data.get("question")),
      String(data.get("description")),
      normalizedOutcomes,
      BigInt(closeTime),
      BigInt(resolutionTime),
      arbitrator,
    ] as const;
    setPendingKind("creation");
    const submissionOptions = {
      onSuccess: (submittedHash: `0x${string}`) =>
        setSubmittedTransaction({ hash: submittedHash, kind: "creation" }),
    };
    if (reputationFactory) {
      const topicId = enabledTopics.find(({ name }) => name === topic)?.id;
      if (!topicId) return;
      if (collateralToken === zeroAddress) {
        writeContract(
          {
            address: reputationFactory,
            abi: reputationFactoryAbi,
            functionName: "createNativeMarket",
            args: [...commonArgs, topicId],
            value: liquidity,
            chainId: sepolia.id,
          },
          submissionOptions,
        );
      } else {
        writeContract(
          {
            address: reputationFactory,
            abi: reputationFactoryAbi,
            functionName: "createTokenMarket",
            args: [...commonArgs, topicId, collateralToken, liquidity],
            chainId: sepolia.id,
          },
          submissionOptions,
        );
      }
    } else if (v3FactoryAddress) {
      if (collateralToken === zeroAddress) {
        writeContract(
          {
            address: v3FactoryAddress,
            abi: v3FactoryAbi,
            functionName: "createNativeMarket",
            args: commonArgs,
            value: liquidity,
            chainId: sepolia.id,
          },
          submissionOptions,
        );
      } else {
        writeContract(
          {
            address: v3FactoryAddress,
            abi: v3FactoryAbi,
            functionName: "createTokenMarket",
            args: [...commonArgs, collateralToken, liquidity],
            chainId: sepolia.id,
          },
          submissionOptions,
        );
      }
    } else {
      writeContract(
        {
          address: creationFactory,
          abi: factoryAbi,
          functionName: "createMarket",
          args: commonArgs,
          value: liquidity,
          chainId: sepolia.id,
        },
        submissionOptions,
      );
    }
  }

  return (
    <main>
      <nav>
        <Link className="brand" href="/">
          <span>◈</span>Kronosight
        </Link>
        <Link href="/">Markets</Link>
        <span className="network">
          <i />
          Sepolia
        </span>
        <WalletButton />
      </nav>
      <section className="formPage">
        <p className="eyebrow">NEW PREDICTION</p>
        <h1>Create a market</h1>
        <p>
          Define a clear question, seed its liquidity, and choose an independent
          arbitrator. New markets currently use {creationVersion}.
        </p>
        {factoryConfigurationError ? (
          <p className="formMessage error">
            A configured V1-family or V2–V7 factory address is not a valid
            Ethereum address.
          </p>
        ) : !creationFactory ? (
          <p className="formMessage error">
            Set a V1-family or V2–V7 factory address before creating an on-chain
            market.
          </p>
        ) : null}
        {collateralConfigurationFailed && (
          <div className="formMessage error" role="alert">
            <p>Unable to load the supported collateral tokens.</p>
            <button
              className="add"
              type="button"
              onClick={() => {
                void knownTokens.refetch();
                if (knownTokens.data?.length) void tokenDetails.refetch();
              }}
            >
              Retry collateral tokens
            </button>
          </div>
        )}
        {collateralConfigurationLoading && (
          <p className="formMessage">Loading supported collateral tokens…</p>
        )}
        {topicConfigurationLoading && (
          <p className="formMessage">Loading forecasting topics…</p>
        )}
        {topicConfigurationFailed && (
          <div className="formMessage error" role="alert">
            <p>Unable to load forecasting topics.</p>
            <button
              className="add"
              type="button"
              onClick={() => {
                void registry.refetch();
                if (registry.data) void topicDetails.refetch();
              }}
            >
              Retry forecasting topics
            </button>
          </div>
        )}
        {reputationFactory &&
          !topicConfigurationLoading &&
          !topicConfigurationFailed &&
          !enabledTopics.length && (
            <p className="formMessage error" role="alert">
              The reputation registry has no enabled forecasting topics.
            </p>
          )}
        <form onSubmit={submit}>
          <label>
            Market question
            <input
              name="question"
              required
              minLength={10}
              placeholder="Will…?"
            />
          </label>
          <label>
            Description
            <textarea
              name="description"
              required
              minLength={20}
              rows={4}
              placeholder="Define exactly how and when this market resolves."
            />
          </label>
          <fieldset>
            <legend>Outcomes</legend>
            {outcomes.map((outcome, index) => (
              <div className="outcomeInput" key={index}>
                <input
                  aria-label={`Outcome ${index + 1}`}
                  required
                  value={outcome}
                  onChange={(event) =>
                    setOutcomes(
                      outcomes.map((item, itemIndex) =>
                        itemIndex === index ? event.target.value : item,
                      ),
                    )
                  }
                />
                {outcomes.length > 2 && (
                  <button
                    aria-label={`Remove outcome ${index + 1}`}
                    type="button"
                    onClick={() =>
                      setOutcomes(
                        outcomes.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            {outcomes.length < 8 && (
              <button
                className="add"
                type="button"
                onClick={() => setOutcomes([...outcomes, ""])}
              >
                + Add outcome
              </button>
            )}
          </fieldset>
          <div className="two">
            <label>
              Trading deadline
              <input name="closeTime" required type="datetime-local" />
            </label>
            <label>
              Resolution date
              <input name="resolutionTime" required type="datetime-local" />
            </label>
          </div>
          <label>
            Arbitrator wallet
            <input
              name="arbitrator"
              required
              pattern="0x[a-fA-F0-9]{40}"
              placeholder="0x…"
            />
          </label>
          {reputationFactory && (
            <label>
              Forecasting topic
              <select
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
              >
                {enabledTopics.map(({ name, label }) => (
                  <option value={name} key={name}>
                    {label}
                  </option>
                ))}
              </select>
              <small>
                {v7FactoryAddress
                  ? "V7 uses accelerated reputation-weighted resolution voting with inherited credentials. "
                  : v5FactoryAddress
                    ? "Topic reputation weights resolution votes but never changes the payout per winning share."
                    : "Topic reputation changes only the forecast signal, never payouts."}
              </small>
            </label>
          )}
          <label htmlFor="liquidity">Initial liquidity</label>
          {collateralFactory && (
            <label>
              Collateral asset
              <select
                disabled={collateralConfigurationUnavailable}
                value={collateralToken}
                onChange={(event) =>
                  setCollateralToken(event.target.value as Address)
                }
              >
                <option value={zeroAddress}>Sepolia ETH</option>
                {(knownTokens.data ?? []).map((token, index) => {
                  const config = tokenDetails.data?.[index * 2]?.result as
                    | readonly [boolean, number]
                    | undefined;
                  const symbol = tokenDetails.data?.[index * 2 + 1]?.result as
                    | string
                    | undefined;
                  return config?.[0] ? (
                    <option value={token} key={token}>
                      {symbol ?? token}
                    </option>
                  ) : null;
                })}
              </select>
            </label>
          )}
          <div className="amount">
            <input
              id="liquidity"
              name="liquidity"
              required
              type="number"
              min="0.001"
              step="0.001"
              placeholder="0.10"
              value={liquidityAmount}
              onChange={(event) => setLiquidityAmount(event.target.value)}
            />
            <b>{selectedSymbol}</b>
          </div>
          <small>More liquidity means more stable prices.</small>
          {needsApproval && collateralFactory && (
            <button
              className="add"
              type="button"
              disabled={
                !account || !isSepolia || parsedLiquidity <= 0n || isPending
              }
              onClick={() => {
                setPendingKind("approval");
                writeContract(
                  {
                    address: collateralToken,
                    abi: erc20Abi,
                    functionName: "approve",
                    args: [collateralFactory, parsedLiquidity],
                    chainId: sepolia.id,
                  },
                  {
                    onSuccess: (submittedHash) =>
                      setSubmittedTransaction({
                        hash: submittedHash,
                        kind: "approval",
                      }),
                  },
                );
              }}
            >
              {isPending && pendingKind === "approval"
                ? `Confirm ${selectedSymbol} approval…`
                : `Approve ${selectedSymbol}`}
            </button>
          )}
          <button
            className="primary wide"
            disabled={
              !creationFactory ||
              !isConnected ||
              !isSepolia ||
              isPending ||
              needsApproval ||
              collateralConfigurationUnavailable ||
              topicConfigurationUnavailable
            }
          >
            {!isConnected
              ? "Connect wallet to create"
              : !isSepolia
                ? "Switch wallet to Sepolia"
                : isPending
                  ? "Confirm in wallet…"
                  : "Create market"}
          </button>
          {validationError && (
            <p className="formMessage error" role="alert">
              {validationError}
            </p>
          )}
          {submittedTransaction && (
            <p className="formMessage">
              {submittedTransaction.kind === "approval"
                ? "Approval submitted: "
                : "Market creation submitted: "}
              <a
                href={`https://sepolia.etherscan.io/tx/${submittedTransaction.hash}`}
                target="_blank"
                rel="noreferrer"
              >
                view on Etherscan
              </a>
            </p>
          )}
          {receipt.isSuccess && submittedTransaction?.kind === "approval" && (
            <p className="formMessage success">
              Token approval confirmed. You can now create the market.
            </p>
          )}
          {receipt.isSuccess && submittedTransaction?.kind === "creation" && (
            <p className="formMessage success">
              Market created successfully. Return to the market list to load it.
            </p>
          )}
          {error && <p className="formMessage error">{error.message}</p>}
        </form>
      </section>
    </main>
  );
}
