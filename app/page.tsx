"use client";
import { useState } from "react";
import Link from "next/link";
import { appChainLabel, isLocalChain } from "@/lib/chain";
import { WalletButton } from "@/components/wallet-button";
import { MarketCard } from "@/components/market-card";
import { OnchainMarkets } from "@/components/onchain-markets";
import { markets } from "@/lib/markets";
export default function Home() {
  const [filter, setFilter] = useState("All");
  const shown = markets.filter(
    (m) =>
      filter === "All" ||
      (filter === "Open" ? m.status === "Open" : m.status !== "Open"),
  );
  return (
    <main>
      <nav>
        <Link className="brand" href="/">
          <span>◈</span>Kronosight
        </Link>
        <div className="navlinks">
          <Link href="/">Markets</Link>
          <Link href="/create">Create market</Link>
        </div>
        <span className="network">
          <i />
          {appChainLabel}
        </span>
        <WalletButton />
      </nav>
      <section className="hero">
        <div>
          <p className="eyebrow">THE CROWD KNOWS</p>
          <h1>
            Trade on what
            <br />
            <em>happens next.</em>
          </h1>
          <p>
            Put your conviction to work. Buy outcome shares, watch live
            probabilities, and redeem when you&apos;re right.
          </p>
          <div className="actions">
            <Link className="primary" href="#markets">
              Explore markets
            </Link>
            <Link className="secondary" href="/create">
              Create a market →
            </Link>
          </div>
        </div>
        <div className="heroStat">
          <span>LIVE MARKET</span>
          <p>
            Will Ethereum exceed
            <br />
            $10,000 before 2028?
          </p>
          <strong>
            62<small>%</small>
          </strong>
          <div className="trend">↗ +7.4% this month</div>
        </div>
      </section>
      <section id="markets" className="listing">
        <header>
          <div>
            <p className="eyebrow">DISCOVER</p>
            <h2>Prediction markets</h2>
          </div>
          <div className="filters">
            {["All", "Open", "Closed"].map((f) => (
              <button
                className={f === filter ? "active" : ""}
                key={f}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </header>
        <OnchainMarkets filter={filter} />
        <p className="eyebrow demoLabel">DEMO MARKETS</p>
        <div className="grid">
          {shown.map((m) => (
            <MarketCard market={m} key={m.id} />
          ))}
        </div>
      </section>
      <footer>
        <span>◈ Kronosight</span>
        <p>
          Built for {appChainLabel}.{" "}
          {isLocalChain ? "Disposable local" : "Test"}
          ETH only — no real funds.
        </p>
      </footer>
    </main>
  );
}
