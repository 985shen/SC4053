import Link from "next/link";
import { formatMarketDateTime } from "@/lib/date-time";
import type { Market } from "@/lib/markets";
export function MarketCard({ market }: { market: Market }) {
  return (
    <Link className="card" href={`/markets/${market.id}`}>
      <div className="cardTop">
        <span className={`badge ${market.status === "Open" ? "live" : ""}`}>
          {market.status}
        </span>
        <span className="volume">{market.volume} volume</span>
      </div>
      <h3>{market.title}</h3>
      <div className="outcomes">
        {market.outcomes.map((o) => (
          <div className="chartRow resultRow cardResultRow" key={o.name}>
            <b className="resultLabel">{o.name}</b>
            <div className="bar">
              <i
                className={o.name.toLowerCase() === "no" ? "noOutcome" : ""}
                style={{ width: `${o.probability}%` }}
              />
            </div>
            <strong>{o.probability}%</strong>
          </div>
        ))}
      </div>
      <div className="meta">
        <span>
          Trading closes<strong>{formatMarketDateTime(market.closes)}</strong>
        </span>
        <span>
          Resolves<strong>{formatMarketDateTime(market.resolves)}</strong>
        </span>
      </div>
    </Link>
  );
}
