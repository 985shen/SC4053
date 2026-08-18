import Link from "next/link";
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
        {market.outcomes.map((o, i) => (
          <div className="outcome" key={o.name}>
            <div>
              <span className={`dot d${i}`} />
              {o.name}
            </div>
            <strong>{o.probability}%</strong>
            <div className="bar">
              <i style={{ width: `${o.probability}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="meta">
        <span>
          Trading closes<strong>{market.closes}</strong>
        </span>
        <span>
          Resolves<strong>{market.resolves}</strong>
        </span>
      </div>
    </Link>
  );
}
