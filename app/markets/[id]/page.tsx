"use client";

import Link from "next/link";
import { use, useState } from "react";
import { isAddress, parseEther } from "viem";
import { WalletButton } from "@/components/wallet-button";
import { OnchainMarketDetail } from "@/components/onchain-market-detail";
import { markets } from "@/lib/markets";

export default function Detail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const market = markets.find((item) => item.id === Number(id)) ?? markets[0];
  const [choice, setChoice] = useState(0);
  const [amount, setAmount] = useState("0.1");
  const estimate =
    amount && Number(amount) > 0
      ? (
          (Number(amount) / (market.outcomes[choice].probability / 100)) *
          0.97
        ).toFixed(3)
      : "0";

  return (
    <main>
      <nav>
        <Link className="brand" href="/">
          <span>◈</span>CrowdCast
        </Link>
        <Link href="/">← All markets</Link>
        <span className="network">
          <i />
          Sepolia
        </span>
        <WalletButton />
      </nav>
      {isAddress(id) ? (
        <OnchainMarketDetail address={id} />
      ) : (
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
                <b>{market.closes}</b>
              </div>
              <div>
                <span>Resolution date</span>
                <b>{market.resolves}</b>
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
      )}
    </main>
  );
}
