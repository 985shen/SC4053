# Frontend behavior and configuration

[Back to the project README](../README.md)

## Responsive navigation

On narrow screens, the navigation condenses its brand and keeps both wallet
choices in a single compact row; connection errors expand the navigation instead
of overlapping page content.

## Version-aware factory discovery

The frontend supports every immutable deployment from V1.1 through V4 and the
local V5 candidate. Configure
comma-separated factory lists newest-first:

- `NEXT_PUBLIC_FACTORY_ADDRESS` — V1-family factories (V1.2 before V1.1).
- `NEXT_PUBLIC_V2_FACTORY_ADDRESS` — V2 order-book factories.
- `NEXT_PUBLIC_V3_FACTORY_ADDRESS` — V3 native/token factories.
- `NEXT_PUBLIC_V4_FACTORY_ADDRESS` — V4 native/token/reputation factories. The
  deployed Sepolia factory is `0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2`.
- `NEXT_PUBLIC_V5_FACTORY_ADDRESS` — V5 reputation-voting factories. No Sepolia
  V5 address is documented or authorized yet.

The newest configured product version receives new market-creation transactions;
V5 takes precedence over V4, V3, V2, and then the V1 family. Discovery still reads
every configured factory and routes each market through its matching ABI, so
older positions and liabilities remain accessible. Never replace an older
factory address with the V4 address or remove a factory that owns live state.
With no factory configured, the interface disables live actions and clearly
labels the sample catalog as demo data.

Configured addresses are validated before RPC requests. Contract-read failures
show retryable errors rather than indefinite loading placeholders, and unknown
demo-market IDs show a dedicated not-found page. All writes are pinned to
Sepolia and disabled while the wallet is on another network.

## Market discovery, history, and V4 signals

Live cards participate in the Open/Closed filters and show lifecycle status,
collateral-derived probabilities, deadlines, collateral, and bet count. Detail
pages show volume, wallet positions, and purchase history reconstructed from
bounded `SharesBought` log scans. V2–V5 pages also show escrowed shares and
reconstruct sell orders from public events before confirming their current
contract state.

V3 and V4 support native ETH and allowlisted ERC-20 collateral with the market's
stored symbol and decimals. V4 additionally displays the immutable topic and the
reputation-weighted forecast separately from the collateral-derived probability.
Connected participants can inspect their topic score and evidence state and,
after resolution, permissionlessly finalize their own one-time reputation
observation when eligible. Reputation finalization is independent from financial
claims. Event display and settlement never require an on-chain bettor list.

V5 retains that forecast display and adds a distinct resolution-voting panel.
During commit, eligible voters choose an outcome and supply a private 32-byte
salt; the browser derives the domain-separated commitment without publishing the
choice. The user must preserve the salt until reveal. The panel then exposes
reveal, permissionless tally, eligible-voter dispute, undisputed finalization,
and arbitrator dispute-resolution actions only in their on-chain windows. It
shows per-outcome revealed weights and labels V4's forecast as separate from the
V5 vote that can determine payouts.

## Market creation

Creation validates unique non-empty outcomes, future ordered timestamps,
positive liquidity, and an arbitrator distinct from the creator. V3–V5
creators choose native ETH or an allowlisted token and approve token liquidity
when needed. V4 and V5 creators also choose one enabled topic: Politics, Sports,
Economics, or Technology. The contracts independently enforce these constraints.
Multi-outcome probabilities normalize to exactly 100% at contract precision and
display with two decimal places.

## Trading, lifecycle, and settlement

Primary purchases quote variable collateral amounts with slippage protection.
V2–V5 holders can create, partially fill, or cancel fixed-price sell orders while
trading is open and the order has not expired. Once an order expires or trading
closes, its unfilled escrowed shares become recoverable instead of tradable.
V4–V5 transfer the signal basis to the buyer and reweight it with the buyer's
topic score without changing collateral-backed shares or payouts.

Lifecycle actions appear only when their on-chain timing and wallet requirements
are satisfied. V1–V4 expose arbitrator resolution after `resolutionTime`; V5
instead exposes commit, reveal, tally, dispute, and finalization in sequence and
uses the arbitrator only for a disputed vote. Public cancellation appears after
the version-specific liveness deadline, and claims appear only for wallets with
available funds. Open pages refresh controls as lifecycle boundaries pass.
Participant payouts or refunds, seller proceeds, and creator remainders remain
independent pull payments.

## Environment setup

Use only a credential-free endpoint in `NEXT_PUBLIC_SEPOLIA_RPC_URL`, because
Next.js embeds public variables in browser code. See the
[Cursor Cloud Agent guide](cursor-cloud-agent.md), the main
[quick start](../README.md#quick-start), and the
[V4 deployment report](deployments/sepolia-v4.md) for verified addresses and
public live-test evidence.

For an isolated browser smoke test, set
`NEXT_PUBLIC_LOCAL_RPC_URL=http://127.0.0.1:8545`. This development-only override
uses a disposable Anvil chain with chain ID `31337` instead of Sepolia. Configure
only localhost factory addresses in that shell, use Anvil-generated accounts,
and discard the chain afterward.
