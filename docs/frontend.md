# Frontend behavior and configuration

[Back to the project README](../README.md)

## Responsive navigation

On narrow screens, the navigation condenses its brand and keeps both wallet
choices in a single compact row; connection errors expand the navigation instead
of overlapping page content.

## Version-aware factory discovery

The frontend supports every immutable deployment from V1.1 through V7. Configure
comma-separated factory lists newest-first:

- `NEXT_PUBLIC_FACTORY_ADDRESS` — V1-family factories (V1.2 before V1.1).
- `NEXT_PUBLIC_V2_FACTORY_ADDRESS` — V2 order-book factories.
- `NEXT_PUBLIC_V3_FACTORY_ADDRESS` — V3 native/token factories.
- `NEXT_PUBLIC_V4_FACTORY_ADDRESS` — V4 native/token/reputation factories. The
  deployed Sepolia factory is `0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2`.
- `NEXT_PUBLIC_V5_FACTORY_ADDRESS` — V5 reputation-voting factories. The
  deployed Sepolia factory is `0x3Fa9dBe06aCF6027F7A159c327869bd012dB8204`;
  its live voting matrix remains separately tracked.
- `NEXT_PUBLIC_V6_FACTORY_ADDRESS` — the failed immutable V6 deployment. Leave
  it empty by default; it may be configured only to inspect and audit historical
  V6 markets, not to create new markets.
- `NEXT_PUBLIC_V7_FACTORY_ADDRESS` — V7 corrected accelerated-voting factories.
  The deployed Sepolia factory is `0xbF4aAeaAa4bc7c67365Da6E0deaF0580dba4f383`; V7 takes precedence for creation.

Discovery reads V7, V6, then V5, V4, V3, V2, and then the V1 family, routing each
market through its matching ABI so historical positions remain accessible. New
market creation selects V7 when configured, deliberately excludes failed V6, and otherwise selects V5, V4, V3, V2, or
the V1 family in that order. Never replace an older factory address or remove a
factory that owns live state.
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
bounded `SharesBought` log scans. V2–V7 pages also show escrowed shares and
reconstruct sell orders from public events before confirming their current
contract state. Live and demo market deadlines use the same UTC date-time format,
`D Mon YYYY h:mm:ss AM/PM`; demo fixtures explicitly use `12:00:00 AM`.

V3 and V4 support native ETH and allowlisted ERC-20 collateral with the market's
stored symbol and decimals. V4 additionally displays the immutable topic and the
reputation-weighted forecast separately from the collateral-derived probability.
Connected participants can inspect their topic score and evidence state and,
after resolution, permissionlessly finalize their own one-time reputation
observation when eligible. Reputation finalization is independent from financial
claims. Event display and settlement never require an on-chain bettor list.

V5–V7 retain that forecast display and adds a distinct resolution-voting panel.
During commit, eligible voters choose an outcome and supply a private 32-byte
salt; the browser derives the domain-separated commitment without publishing the
choice. The user must preserve the salt until reveal. The panel then exposes
reveal, permissionless tally, eligible-voter dispute, undisputed finalization,
and arbitrator dispute-resolution actions only in their on-chain windows. It
shows per-outcome revealed weights and labels V4's forecast as separate from the
V5–V7 vote that can determine payouts.

## Market creation

Creation validates unique non-empty outcomes, future ordered timestamps,
positive liquidity, and an arbitrator distinct from the creator. V3–V7
creators choose native ETH or an allowlisted token and approve token liquidity
when needed. V4–V7 creators also choose one enabled topic: Politics, Sports,
Economics, or Technology. The contracts independently enforce these constraints.
Multi-outcome probabilities normalize to exactly 100% at contract precision and
display with two decimal places.

## Trading, lifecycle, and settlement

Primary purchases quote variable collateral amounts with slippage protection.
V2–V7 holders can create, partially fill, or cancel fixed-price sell orders while
trading is open and the order has not expired. Once an order expires or trading
closes, its unfilled escrowed shares become recoverable instead of tradable.
V4–V7 transfer the signal basis to the buyer and reweight it with the buyer's
topic score without changing collateral-backed shares or payouts.

Lifecycle actions appear only when their on-chain timing and wallet requirements
are satisfied. V1–V4 expose arbitrator resolution after `resolutionTime`; V5–V7
instead expose commit, reveal, tally, dispute, and finalization in sequence and
uses the arbitrator only for a disputed vote. Public cancellation appears after
the version-specific liveness deadline, and claims appear only for wallets with
available funds. Open pages refresh controls as lifecycle boundaries pass.
Participant payouts or refunds, seller proceeds, and creator remainders remain
independent pull payments.

Kronosight charges no protocol fees across its market versions. Wallets still pay Sepolia gas when submitting transactions. V7 voting eligibility tracks topic reputation and exposure by wallet address. One person can control multiple addresses, so a count of eligible wallets cannot establish a count of distinct people.

## Environment setup

Use only a credential-free endpoint in `NEXT_PUBLIC_SEPOLIA_RPC_URL`, because
Next.js embeds public variables in browser code. See the
[Cursor Cloud Agent guide](cursor-cloud-agent.md), the main
[quick start](../README.md#quick-start), and the
[V4 deployment report](deployments/sepolia-v4.md) for verified addresses and
public live-test evidence.
