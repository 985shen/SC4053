"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { isAddress, parseEther } from "viem";
import {
  useAccount,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { WalletButton } from "@/components/wallet-button";
import { factoryAbi, factoryAddress } from "@/lib/contracts";

export default function Create() {
  const { isConnected } = useAccount();
  const { data: hash, error, isPending, writeContract } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });
  const [outcomes, setOutcomes] = useState(["Yes", "No"]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!factoryAddress) return;
    const data = new FormData(event.currentTarget);
    const arbitrator = String(data.get("arbitrator"));
    if (!isAddress(arbitrator)) return;

    writeContract({
      address: factoryAddress,
      abi: factoryAbi,
      functionName: "createMarket",
      args: [
        String(data.get("question")),
        String(data.get("description")),
        outcomes.map((outcome) => outcome.trim()),
        BigInt(
          Math.floor(new Date(String(data.get("closeTime"))).getTime() / 1000),
        ),
        BigInt(
          Math.floor(
            new Date(String(data.get("resolutionTime"))).getTime() / 1000,
          ),
        ),
        arbitrator,
      ],
      value: parseEther(String(data.get("liquidity"))),
    });
  }

  return (
    <main>
      <nav>
        <Link className="brand" href="/">
          <span>◈</span>CrowdCast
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
          arbitrator.
        </p>
        {!factoryAddress && (
          <p className="formMessage error">
            Set NEXT_PUBLIC_FACTORY_ADDRESS before creating an on-chain market.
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
          <label>
            Initial liquidity
            <div className="amount">
              <input
                name="liquidity"
                required
                type="number"
                min="0.001"
                step="0.001"
                placeholder="0.10"
              />
              <b>ETH</b>
            </div>
            <small>More liquidity means more stable prices.</small>
          </label>
          <button
            className="primary wide"
            disabled={!factoryAddress || !isConnected || isPending}
          >
            {!isConnected
              ? "Connect wallet to create"
              : isPending
                ? "Confirm in wallet…"
                : "Create market"}
          </button>
          {hash && (
            <p className="formMessage">
              Transaction submitted:{" "}
              <a
                href={`https://sepolia.etherscan.io/tx/${hash}`}
                target="_blank"
                rel="noreferrer"
              >
                view on Etherscan
              </a>
            </p>
          )}
          {receipt.isSuccess && (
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
