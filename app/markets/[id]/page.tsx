"use client";

import Link from "next/link";
import { use, useState } from "react";
import { isAddress, parseEther } from "viem";
import { WalletButton } from "@/components/wallet-button";
import { OnchainMarketDetail } from "@/components/onchain-market-detail";
import { formatMarketDateTime } from "@/lib/date-time";
import { markets } from "@/lib/markets";

const emptySearchParams: Promise<{ version?: string }> = Promise.resolve({});

export default function Detail({
  params,
  searchParams = emptySearchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ version?: string }>;
}) {
  const { id } = use(params);
  const { version } = use(searchParams);
  const isOnchainMarket = isAddress(id);
  const market = markets.find((item) => item.id === Number(id));
  const [choice, setChoice] = useState(0);
  const [amount, setAmount] = useState("0.1");
  const selectedProbability = market?.outcomes[choice]?.probability;
  const estimate =
    amount && Number(amount) > 0 && selectedProbability
      ? ((Number(amount) / (selectedProbability / 100)) * 0.97).toFixed(3)
      : "0";

  return (
    <main>
      <nav>
        <Link className="brand" href="/">
          <span>◈</span>Kronosight
        </Link>
        <Link href="/">← All markets</Link>
        <span className="network">
          <i />
          Sepolia
        </span>
        <WalletButton />
      </nav>
      {isOnchainMarket ? (
        <OnchainMarketDetail
          address={id}
          version={
            version === "v7" ||
            version === "v6" ||
            version === "v5" ||
            version === "v4" ||
            version === "v3" ||
            version === "v2" ||
            version === "v1"
              ? version
              : undefined
          }
        />
      ) : market ? (
        <div className="detail">
          <section>
            <span className="badge live">Demo · {market.status}</span>
            <h1>{market.title}</h1>
            <p className="lead">{market.description}</p>
            <div className="chart">
              <p>IMPLIED PROBABILITY</p>
              {market.outcomes.map((item, index) => (
                <div className="chartRow" key={item.name}>
                  <span className={`dot d${index}`} />
                  <b>{item.name}</b>
                  <div className="bar">
                    <i style={{ width: `${item.probability}%` }} />
                  </div>
                  <strong>{item.probability}%</strong>
                </div>
              ))}
            </div>
            <div className="info">
              <div>
                <span>Trading closes</span>
                <b>{formatMarketDateTime(market.closes)}</b>
              </div>
              <div>
                <span>Resolution date</span>
                <b>{formatMarketDateTime(market.resolves)}</b>
              </div>
              <div>
                <span>Arbitrator</span>
                <b>{market.arbitrator}</b>
              </div>
              <div>
                <span>Total volume</span>
                <b>{market.volume}</b>
              </div>
            </div>
          </section>
          <aside className="trade">
            <h2>Demo quote</h2>
            <label>Choose an outcome</label>
            <div className="choice">
              {market.outcomes.map((item, index) => (
                <button
                  className={choice === index ? "selected" : ""}
                  onClick={() => setChoice(index)}
                  key={item.name}
                >
                  {item.name}
                  <b>{item.probability}¢</b>
                </button>
              ))}
            </div>
            <label htmlFor="amount">Amount</label>
            <div className="amount">
              <input
                id="amount"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
              <b>ETH</b>
            </div>
            <div className="quote">
              <span>
                Estimated shares<b>{estimate}</b>
              </span>
              <span>
                Potential payout<b>{estimate} ETH</b>
              </span>
              <span>
                Max slippage<b>3%</b>
              </span>
            </div>
            <button
              className="primary wide"
              onClick={() => {
                try {
                  parseEther(amount);
                } catch {
                  return;
                }
              }}
            >
              Demo only
            </button>
            <p className="fine">
              Deploy and configure a factory to trade live Sepolia markets.
            </p>
          </aside>
        </div>
      ) : (
        <section className="formPage" role="alert">
          <p className="eyebrow">MARKET NOT FOUND</p>
          <h1>No market matches this URL.</h1>
          <p>
            Check the market ID or contract address, then return to the market
            list and choose an available market.
          </p>
          <Link className="primary" href="/">
            Browse markets
          </Link>
        </section>
      )}
    </main>
  );
}
