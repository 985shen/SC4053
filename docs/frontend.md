# Frontend behavior and configuration

[Back to the project README](../README.md)

## Responsive navigation

On narrow screens, the navigation condenses its brand and keeps both wallet choices in a single compact row; connection errors expand the navigation instead of overlapping page content.

## Factory discovery and network safety

Set `NEXT_PUBLIC_FACTORY_ADDRESS` to the comma-separated, newest-first V1-family factory list (V1.2 before V1.1) and `NEXT_PUBLIC_V2_FACTORY_ADDRESS` to the separately versioned V2 list. When V2 is configured, its first factory receives new market creation transactions; otherwise creation falls back to the first V1-family factory. The interface discovers markets from every configured factory and routes each market through its matching ABI so earlier liabilities remain accessible. Until a factory is configured, the interface keeps live actions disabled and clearly labels its sample catalog as demo data.

The configured factory address is validated before any RPC request. Contract-read failures show retryable error states instead of indefinite loading placeholders, and unknown demo-market IDs show a dedicated not-found page. All contract writes are pinned to Sepolia and remain disabled while the connected wallet is on another network.

## Market discovery and history

Live market cards participate in the Open/Closed filters and show lifecycle status, outcome probabilities, trading and resolution dates, collateral, and total bet count. Cards move between the filters at the exact trading deadline. Market details also display cumulative trading volume, the connected wallet's available shares for every outcome, and a market-wide purchase history reconstructed from public `SharesBought` events using provider-friendly bounded block ranges, with links to the Sepolia transactions. V2 pages additionally show escrowed shares and reconstruct sell orders from public events before confirming their current contract state. Participant settlement remains pull-based; displaying events does not require storing or iterating over a bettor list in the contract.

## Market creation

Market creation validates unique non-empty outcomes, future ordered timestamps, positive liquidity, and an arbitrator address independent from the creator before requesting a transaction. The contract independently enforces the creator/arbitrator separation. Multi-outcome probabilities are normalized to exactly 100% at contract precision and displayed with two decimal places.

## Lifecycle and settlement

Lifecycle actions are shown only when their on-chain timing and wallet requirements are satisfied: arbitrator resolution after the resolution timestamp, public cancellation after the grace period, and settlement claims only for wallets with available funds.
Open market pages automatically refresh their time-dependent controls as trading, resolution, and cancellation boundaries pass; a manual reload is not required.

Creators see a separate settlement action after resolution or cancellation to recover liquidity remaining after participant liabilities are reserved. Participant payout/refund claims and creator remainder claims are independent pull payments.

## Environment setup

See the [Cursor Cloud Agent guide](cursor-cloud-agent.md) for managed cloud environments and the main [quick start](../README.md#quick-start) for local configuration.
