# SC4053 - Blockchain Technology

## Members

- Ong Jee Shen

# Kronosight Prediction Market

Kronosight is a prediction market on Ethereum’s Sepolia test network. A creator poses a question and funds a market. Participants buy shares in the outcomes they expect, trade those shares with other holders, and vote on the result. **V7 is the active version** for new markets. It supports Sepolia ETH and allowlisted tokens such as test Singapore dollars (kSGD).

## See it in action

[Watch the project demo](https://youtu.be/gTe4mJyyPD4) · [Follow the V7 walkthrough](docs/demo-v7.md)

![Kronosight market listing on Sepolia](docs/screenshots/v7-market-listing.png)

Browse markets by trading status, then open a market to see its outcomes, collateral, and settlement details.

## How a market works

1. **Create.** Choose a topic, two to eight outcomes, trading and resolution deadlines, and an independent arbitrator. Supply the initial liquidity in the market’s collateral currency.
2. **Trade.** Buy shares from the market or fill a holder’s fixed-price sell order. A sale transfers existing shares to the buyer. Trading ends at the close time.
3. **Vote.** At resolution time, eligible holders with established topic credentials commit a hidden choice, then reveal it. Net stake and topic reputation determine voting weight. If revealed votes reach quorum, anyone can tally the provisional result.
4. **Settle.** After final resolution, each winning share redeems for one smallest unit of collateral. Topic reputation can influence which outcome wins. The redemption rate is the same for every winner. Holders claim payouts or cancellation refunds themselves, and sellers withdraw their proceeds separately.

```mermaid
flowchart TD
    Market["Fund market and trade shares"] --> Close["Trading closes"]
    Close --> Vote["Commit and reveal at resolution time"]
    Vote -->|Quorum reached| Tally["Tally the vote"]
    Tally -->|Dispute window expires| Final["Anyone can finalize"]
    Tally -->|Revealing voter disputes| Ruling["Arbitrator rules"]
    Final --> Claim["Winners claim payouts"]
    Ruling --> Claim
    Vote -->|Vote stalls past deadline| Cancel["Anyone can cancel"]
    Cancel --> Refund["Holders claim refunds"]
```

## Architecture

The Next.js frontend uses wagmi and viem to discover markets from configured factories and read each market through its version-specific contract interface. Browsing needs only a Sepolia RPC connection. Creating a market, trading, voting, or claiming funds requires a wallet to sign a transaction.

```mermaid
flowchart TD
    UI["Next.js frontend"] -->|Read state and events| RPC["Sepolia RPC"]
    UI -->|Request signature| Wallet["Connected wallet"]
    Wallet -->|Submit transaction| RPC
    subgraph V7["V7 contracts on Sepolia"]
        Factory["Market factory"] -->|Request deployment| Deployer["Market deployer"]
        Deployer -->|Create| Market["Market"]
        Factory -->|Register market| Registry["Topic reputation registry"]
        Market -->|Read scores and record observations| Registry
    end
    RPC -->|Discover or create markets| Factory
    RPC -->|Trade, vote, or claim| Market
```

Each market contract holds its collateral and enforces its trading and settlement rules. The registry tracks reputation by topic across markets. The market detail page displays both the probability implied by collateral and a forecast weighted by participants’ topic reputations. The resolution vote determines which outcome pays out, subject to the dispute process.

## Quick start

For the wallet-free demo catalog, use Node.js 22.23.2 and npm 10.9.8. From the repository root, leave the factory environment variables unset and run:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000` to explore the sample markets.

To browse the deployed V7 markets, copy [the environment template](.env.example) to `.env.local` and restart the dev server. The template includes the public V7 factory and a credential-free Sepolia RPC endpoint. Connect a dedicated Sepolia test wallet when you want to transact. [Setup and wallet prerequisites](PREREQUISITES.md)

## Validation and project guides

Three V7 markets exercised the settlement paths on Sepolia. An undisputed ETH market settled after the dispute window, a disputed kSGD market settled through its named arbitrator, and a stalled ETH market was cancelled. All three finished with zero residual collateral. Disputed outcomes depend on the arbitrator’s judgment. [V7 results and transaction records](docs/deployments/sepolia-v7.md)

- [Frontend behavior and configuration](docs/frontend.md)
- [Local V7 tests](docs/testing/v7-local.md)
- [Historical deployments](docs/deployments/README.md) and [version compatibility](docs/cumulative-version-policy.md)
- [Development commands and branch policy](AGENTS.md)
