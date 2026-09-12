# Kronosight — Compact AI-Agent Handoff

## Project status and active baseline

Kronosight is an unaudited, Sepolia-only prediction-market project built with
Next.js, React, strict TypeScript, wagmi/viem, TanStack Query, Solidity 0.8.24,
Foundry, Vitest, Testing Library, ESLint, and Prettier. It uses Sepolia test ETH
only and must never be treated as production- or mainnet-ready.

**V7 is the active baseline for new demonstrations, market creation, and live
testing.** It uses V5 `reputationOf` for transitive credentials, retains V6's
ten-minute periods, and completed all three Sepolia paths with zero remaining
market collateral. V1.1–V6 are immutable historical deployments retained for
compatibility, auditability, and access to existing market state. Their
version-specific outcomes belong in the deployment reports and are not the
project's current validation objective:

1. **V2 (complete, V1.2 + Requirement 3):** holders can exit positions before
   trading closes through a fully on-chain peer-to-peer order book.
2. **V3 (complete, V2 + Requirement 4):** markets may use supported ERC-20
   tokens as collateral while retaining native ETH.
3. **V4 (complete historical milestone):** topic-specific forecasting
   reputations and an outcome signal derived from reputation-weighted bets. This
   is not the revised Requirement 5.
4. **V5 (historical deployed candidate):** reputation-weighted
   commit-reveal voting determines market resolution, subject to quorum,
   individual influence limits, disputes, and a cancellation fallback.
5. **V6 (failed immutable deployment):** preserves V5 behavior with ten-minute
   periods, but its registry reads V5 raw reputation rather than V5's
   legacy-aware accessor. The live vote could not start; all three markets were
   cancelled and fully settled. Any correction must use a separately versioned
   successor.
6. **V7 (active, deployed, and live-tested):** preserves the accelerated periods, reads
   V5 through `reputationOf`, and completed native resolution, disputed token
   resolution, and stalled-vote cancellation with every liability settled.

Do not combine these milestones into one contract upgrade. Each version must be
independently deployable, testable, and selectable by the frontend. Functional
scope is cumulative even though deployments and liabilities remain separate:

- **V1.1:** native-ETH prediction markets with a seven-day cancellation grace
  period.
- **V1.2:** all V1.1 functionality with a one-hour cancellation grace period.
- **V2:** all V1.2 functionality plus the peer-to-peer sell order book.
- **V3:** all V2 functionality plus supported ERC-20 collateral, while retaining
  native-ETH markets.
- **V4:** all V3 functionality plus topic reputation and reputation-weighted
  signals.
- **V5:** all V4 functionality plus reputation-weighted resolution voting.
- **V6:** all V5 functionality with ten-minute commit, reveal, dispute, and
  cancellation-grace periods. Its immutable Sepolia deployment is disabled
  because its registry reads V5's raw reputation mapping instead of the
  legacy-aware accessor.
- **V7:** all V6 functionality with corrected transitive credential lookup
  through V5's `reputationOf` accessor. It is the active baseline for new
  demonstrations, market creation, and live testing.

Every new implementation must rerun the preceding version's behavioral and
safety test matrix in addition to tests for its new requirement. Removing prior
functionality requires an explicit requirements change; it is never implicit in
a new version number.

The V2 codebase contains separately versioned market, factory, deployment, and
frontend support for the fully on-chain sell-order book. V2 was deployed and
successfully exercised on Sepolia from commit
`194553c4bc13d6ecaa2b2199ad6044e43957b211`; enable it with its separately
configured factory address while retaining all V1.1 and V1.2 factories.

## V1.1 and V1.2 implemented functionality

- Browse demonstration markets when no factory is configured, or discover live
  markets through a configured Sepolia factory.
- Filter markets as open or closed and inspect lifecycle status, outcomes,
  probabilities, timestamps, collateral, volume, bet count, wallet positions,
  and purchase history reconstructed from `SharesBought` logs.
- Create markets with a question, description, two to eight unique outcomes,
  future close and resolution times, positive ETH liquidity, and a creator-
  independent arbitrator.
- Buy outcome shares using variable ETH amounts, quote gating, and three-percent
  slippage protection.
- Resolve as the nominated arbitrator, cancel unresolved V1.1 markets after seven
  days or V1.2 markets after one hour, and claim winner payouts, cancellation
  refunds, and creator remainders through pull payments.
- Use injected wallets without WalletConnect configuration. WalletConnect is
  optional, wrong-network writes are blocked, and all writes target Sepolia.

PR #11 was merged at commit `036042812e9f05ee629012f5c238e6931e2747fe`
with live Open/Closed filtering, lifecycle metadata, probabilities, exact
deadline refreshes, market-wide event history, and a bounded backward event-log
scanner in `lib/event-logs.ts`.

PR #13 was merged at commit `32a2c55372f48becfa89af33b3c1abf422ee4e1a`
with the credential-free browser RPC override and the public V1.1 deployment and
live-test evidence.

The V1.2 factory was deployed from commit
`90529479ffffa75f694f301e253ab0a720323a3d` with a one-hour cancellation grace
period. Its accelerated cancellation test completed on September 4, 2026.

## V1.1 Sepolia deployment and testing — seven-day grace period

- Source commit deployed: `6f817ad4ab1bfe45a4301e1fd2077b23cec2314a`.
- Factory: `0x3864F1Cc752a428167C86840B1E139F2e51998Bf`.
- Deployment transaction:
  `0xb3d643738e7191ac027f71417c8d8f3916c6148c0241b577290bb4effdc586e6`.
- Resolved happy-path market:
  `0x6315051406ED1980031bFa08e2502bB217164994`.
- Cancellation-path market:
  `0x2d2117CacB8223fF3a0780D320Ef6E4687B26dE7`.
- Factory bytecode, `marketCount()`, and `allMarkets()` were verified against
  Sepolia.
- The live workflow covered creation, opposing purchases, quotes and slippage,
  deadline enforcement, authorization failures, resolution, pull claims,
  repeat-claim rejection, event history, and locally hosted frontend discovery.
- The V1.1 market's immutable seven-day cancellation delay remains unchanged.
  Its deployment report preserves the last verified state of the historical
  cancellation-path market. V1.2's completed one-hour cancellation flow is the
  evidence used for the V1-family live-testing milestone.
- Initial deployment and lifecycle activity charged approximately 0.007519
  Sepolia ETH in gas plus sent collateral, within the authorized 0.025 ETH cap.

## V1.2 Sepolia deployment and testing — one-hour grace period

- Source commit deployed: `90529479ffffa75f694f301e253ab0a720323a3d`.
- Factory: `0xaCBbddeB46D9D973Ea0Ac15fd55BE862023CB144`.
- Deployment transaction:
  `0x9e7e26d3d451e0e02a209664d41b10142f33e34a2cd430a6ef7a48ab2f4573b6`.
- Accelerated cancellation-path market:
  `0x47e0393D0BcF7ef30C002f830C55a54eef992f87`.
- The factory runtime bytecode, `marketCount()`, and `allMarkets()` were verified
  against Sepolia, and the market reported `GRACE_PERIOD() == 3600`.
- The market held 0.0002 ETH total collateral from 0.0001 ETH initial liquidity
  and two opposing 0.00005 ETH purchases.
- Read-only simulations confirmed early cancellation and post-close trading
  failures without spending gas on transactions expected to revert.
- Participant one cancelled permissionlessly after the exact grace boundary;
  both participants pulled their exact refunds, and the creator pulled the
  initial-liquidity remainder.
- Final reads showed `Cancelled` status, zero participant contributions, a set
  creator-claim flag, and a zero contract balance. Repeat claims reverted with
  `NothingToClaim` in read-only simulations.
- Gas cost 0.004100115744351425 Sepolia ETH and gross sent collateral was 0.0002
  Sepolia ETH. The conservative gross spend was 0.004300115744351425 Sepolia
  ETH, within the authorized 0.02 Sepolia ETH cap.
- Complete public transaction links and timestamps are recorded in `README.md`.

## V2 Sepolia deployment and testing

- Source commit: `194553c4bc13d6ecaa2b2199ad6044e43957b211`.
- Factory: `0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E`, deployed by
  `0xE6c918316412436194b27c807DC885BFaAbcAa85` in transaction
  `0x2901a5b0ea99dba1fdbe47e7af57cbeac129351bf85fd9f8e8f9b73bc43f217e`,
  block `11633712`, at `2026-09-04T13:22:24Z`.
- Resolution market: `0x1dDf74C4b09cF546d5c630D9fEB53fB920cC46Cd`. Opposing
  purchases, partial and complete fills, order cancellation and recovery,
  pull-based proceeds, deadline rejection, arbitrator resolution, winner
  claims, and creator settlement passed. Final status is Resolved, with zero
  contract balance and zero pending proceeds.
- Cancellation market: `0x8058c561Fc7CDD149c487E216529fa7FF487e5e6`. Opposing
  purchases, a full secondary fill, pull-based proceeds, permissionless
  cancellation after the 3,600-second grace period, current-holder refunds,
  and creator settlement passed. Final status is Cancelled, with zero contract
  balance and zero pending proceeds.
- The factory has 12,407 bytes of runtime code, reports two markets, and returns
  both expected addresses. Each market reports `VERSION() == 2` and
  `GRACE_PERIOD() == 3600`. Explorer source verification has not been submitted.
- Actual gas was `0.010004627044935792` Sepolia ETH. Gross collateral and order
  payments were `0.000249545454545455` Sepolia ETH. Conservative gross spend,
  without netting claims, was `0.010254172499481247` Sepolia ETH, below the
  explicitly authorized `0.030` Sepolia ETH cap.

## V3 Sepolia deployment and testing

- Source commit: `34f51b699d836797b07a12e51ff06cab5a262f47`.
- Unified factory: `0xB60cEb9a8393E3E8e5876f58bEc4f2Fa3E893b64`.
- Kronosight Test SGD: `0x90A780DC9047F336b27F975D9dB59Fcbdd91600f`.
- Deployment completed in block `11642029` at `2026-09-05T18:19:24Z`.
  Runtime reads verified the factory owner, zero pending owner, the kSGD
  allowlist entry and six decimals, the fixed one-million-token supply, and the
  expected token and factory bytecode. Explorer source verification has not
  been submitted.
- Native resolution market:
  `0x99024197e25ADa33e4795AbE05Af2b4Ddc3837d9`. Opposing purchases, partial and
  complete order fills, order cancellation and recovery, seller proceeds,
  deadline failures, arbitrator resolution, current-holder winner claims, and
  creator settlement passed. Final status is Resolved, with zero ETH balance,
  zero escrow, and zero pending proceeds.
- kSGD cancellation market:
  `0x2172395BCfd4BA8118Cd4a2b5A46876E345c93Ac`. Factory and market approvals,
  opposing purchases, partial and complete token order fills, seller proceeds,
  order cancellation and recovery, permissionless cancellation after 3,600
  seconds, current-holder refunds, and creator settlement passed. Its exact
  pre-cancellation balance of 120 kSGD matched participant and creator
  liabilities; final status is Cancelled with zero kSGD balance, zero escrow,
  and zero pending proceeds.
- The complete run submitted 39 successful transactions using 13,208,196 gas.
  Gas cost `0.015022133414510759` Sepolia ETH; gross native collateral and order
  payments were `0.000220833333333334` ETH. Conservative gross spend was
  `0.015242966747844093` ETH, below the authorized `0.075` ETH cap.
- A locally hosted browser smoke test discovered V1.1, V1.2, V2, and both V3
  markets together and displayed six-decimal kSGD values. It also exposed and
  fixed a BigInt query-key serialization error on live market detail pages.

## V4 Sepolia deployment and testing

- Source commit: `50295fce04fd5edc01227057002d36eb36bd76cc`.
- Factory: `0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2`.
- Topic reputation registry: `0x9999aCa3215a4E3a3E196c875f557FF389e325Fa`.
- Kronosight Test SGD: `0x5238813439963FdafeF1A5eb18C722CD8De72140`.
- Deployment completed in block `11651888` at `2026-09-07T04:36:12Z`.
  Runtime reads verified the factory, registry, token, owner relationships,
  six-decimal kSGD allowlist entry, and the four enabled initial topics.
- The Technology native-resolution market and Economics kSGD-resolution market
  completed primary trading, resolution, one-time reputation finalization,
  participant claims, and creator settlement. The native market also completed
  a secondary share transfer and seller-proceeds withdrawal. Both markets ended
  Resolved with zero collateral balances and zero pending proceeds.
- Both reputation-weighted forecasts normalized to `1e18` and froze at the
  trading boundary. Topic-specific winning-forecaster scores and evidence were
  recorded once in the registry.
- The run submitted 35 successful transactions. One token sell-order attempt
  reverted after its expiry became invalid and changed no state; token secondary
  transfers remain covered by the local V4 lifecycle suite.
- Actual gas, including the reverted attempt, was
  `0.017426592133637421` Sepolia ETH. Conservative gross native spend was
  `0.017634404633637421` Sepolia ETH, below the authorized `0.075` ETH cap.
- Complete addresses, transaction links, lifecycle results, and limitations are
  recorded in `docs/deployments/sepolia-v4.md`.

Configure
`NEXT_PUBLIC_V2_FACTORY_ADDRESS=0x7b22F19Bb7d59633026Df0d53321D6f5BD17bD7E`
to enable V2. Do not remove any V1.1 or V1.2 factory because positions and
liabilities remain independent.

## Versioning and fallback policy

V1.1, V1.2, and every later version are immutable deployments without proxies.
Deploying a new version does not modify or disable an earlier one. A failed or
unsuitable newer version can therefore be removed from the frontend's default
creation flow while earlier versions remain available at their existing factory
and market addresses.

Fallback must be explicit and version-aware:

- Keep every deployed factory address and ABI associated with its contract
  version; label seven-day factories V1.1 and one-hour factories V1.2, and never
  point a V1-family ABI at a newer factory or vice versa.
- Let the frontend select a supported version or route users to the version that
  owns their market. Existing positions and liabilities must always be settled
  through the exact contract version where they were created.
- Never migrate, reinterpret, or abandon live liabilities automatically.
  “Fallback to V1” means directing new compatible activity back to V1.2 (or V1.1
  if explicitly selected) and retaining access to all markets, not moving newer
  positions into an earlier version.
- Prefer a frontend registry/configuration layer over an upgradeable proxy. Add
  an on-chain registry only if its trust, ownership, and failure behavior are
  deliberately designed and tested.
- Keep a newer version disabled by default until its contract suite, frontend
  integration, Sepolia deployment verification, and live smoke test pass.
- Record version labels and contract addresses prominently so users cannot
  confuse markets from different versions.

This policy allows operational rollback of the user interface while preserving
all immutable deployments and their liabilities.

## Non-negotiable invariants

- Never iterate over bettors; keep settlement pull-based.
- Trading ends exactly at `closeTime`; resolution begins at `resolutionTime`.
- Only the nominated arbitrator resolves.
- Anyone may cancel an unresolved V1.1 market after seven days or a V1.2 and V2
  market after one hour.
- Creator and arbitrator remain independent.
- One winning share redeems for one wei.
- Quote rounding favors pool solvency.
- Use custom Solidity errors and checks-effects-interactions.
- Preserve strict TypeScript, accessible HTML, and minimal dependencies.
- Pin writes to Sepolia and load configuration from environment variables.
- Never print, hardcode, persist, or commit secrets.
- Update `README.md` whenever setup, behavior, version support, or public
  deployment metadata changes.
- Never alter, replace, or abandon active liabilities from any deployed version.

## Requirements roadmap

### Completed V1.1 and V1.2 live-testing milestone — Requirements 1 and 2

The V1.2 cancellation-path market using the one-hour grace period was
cancelled and settled on Sepolia. Both participant refunds, the creator remainder
claim, repeat-claim rejection, and public evidence are complete. Continue to
track and settle the V1.1 seven-day market through its immutable contract.

### Completed V2 live-testing milestone — Requirement 3

V2 lets a holder exit or reduce an existing outcome position before `closeTime`
through a fully on-chain peer-to-peer order book and does not implement AMM
sell-back. Sellers create fixed-price orders stored by ID in contract state and
escrow the offered shares. Buyers fill a specified order ID directly; the
contract never searches or loops over orders to find a match. Orders may be
partially filled, and sellers may cancel an unfilled remainder. Every order must
expire no later than `closeTime`, and creating, filling, or cancelling an order
must emit enough information for clients to reconstruct the order book from
Sepolia logs without requiring a trusted database.

V2 defines price and payment rounding, exact-payment or maximum-input
protection, order nonces or equivalent stale-order protection, share escrow and
release, partial-fill accounting, expiry cleanup, and ownership of settlement
rights after each fill. Buyer payments accrue to seller-specific pull
balances instead of being pushed during a fill. Filling and cancellation stop
exactly at `closeTime`; after that boundary, unfilled escrowed shares remain
recoverable without becoming tradable. Every successful fill preserves full
collateralization and transfers only already issued shares, so secondary trades
never create new redemption liability. Settlement and sale proceeds remain
pull-based without iterating over traders or orders.

The frontend reconstructs active orders from bounded event-log scans and
confirms their current on-chain state. A database or external indexer may be
added later only as a disposable discovery cache: contract storage remains
authoritative, and correctness, cancellation, filling, and settlement must not
depend on that service. V1.1 and V1.2 remain available after rollout, and V2
positions and liabilities are never moved into the V1 family as part of a
fallback.

The selected V2 design is sell-only and fee-free. Each primary purchase records
per-outcome cancellation cost basis. A fill transfers basis in proportion to
the shares sold, with the final full exit transferring any rounding remainder,
so cancellation refunds follow current ownership without changing aggregate
collateral liability. Seller proceeds accrue as independent pull balances and
must never be included in creator liquidity.

### V3 — V2 + Requirement 4

V3 must preserve the complete V2 feature and safety surface, including
native-ETH markets and the sell order book, and additionally let a market use a
supported ERC-20 token for liquidity, purchases, sales, and settlement. Each
market selects one collateral asset, and native-ETH markets remain available in
V3. Start with a known Sepolia test token or a controlled mock and explicitly
define the supported-token policy.

V3 must account for token decimals, allowances, balance changes, and safe token
transfers while preserving the rule that one winning share redeems for one
smallest collateral unit. Reject or deliberately handle fee-on-transfer,
rebasing, callback-enabled, and otherwise non-standard tokens; never assume that
the requested transfer amount equals the received amount. Apply
checks-effects-interactions and reentrancy protection to token transfers, retain
pull-based settlement, and test solvency across tokens with different decimals.
Do not reinterpret or migrate the ETH-denominated liabilities of V1.1, V1.2, or
V2.

The selected initial V3 collateral is a controlled, fixed-supply Sepolia test
token named **Kronosight Test SGD** with symbol **kSGD**, six decimals, and a
total supply of 1,000,000 tokens. The unified V3 factory will create both native
ETH and token markets. A transferable factory owner, using two-step ownership
transfers, will manage the supported-token allowlist; disabling a token prevents
new markets from using it without affecting existing markets.

The repository contains the V3 market, unified factory, kSGD token, deployment
script, native-mode V2 regression coverage, token lifecycle tests, and
version-aware frontend configuration and trading flows. V3 is deployed and its
native-resolution and token-cancellation live-test liabilities are fully
settled. Preserve the deployed factory and both markets as an immutable,
supported version.

### Completed V4 — original forecasting interpretation

V4 preserves the complete V3 feature and safety surface, including both
collateral modes and the sell order book, and additionally assigns each
forecaster a reputation score per defined topic, such as politics, sports,
economics, or technology, based only on an auditable history of resolved
forecasts in that topic. A strong politics record must not automatically confer
the same weight in unrelated topics. Specify the initial score, minimum evidence
threshold, scoring and update rules, calibration measurement, decay or
inactivity behavior, bounds, and defenses against sybil accounts, self-dealing,
and manipulation. Reputation is a topic-limited forecasting credential, not a
general social, moral, identity, or behavior score.

For each outcome, compute a reputation-weighted forecast weight from the sum of
participating bets after applying each bettor's reputation for the market's
topic—for example, `sum(bet amount × topic reputation)`—and normalize the
outcome weights into the displayed reputation-weighted probability signal. Thus,
equal-liquidity bets may influence that signal differently when the bettors have
different demonstrated records for the relevant topic. Precisely define
fixed-point scaling, rounding, zero-history behavior, score snapshots, and when
the signal stops updating so the result is deterministic and auditable.

V4 weights current net outcome exposure, not cumulative trade volume, and keeps a
per-account, per-outcome net-stake basis for this signal: a buy adds stake, and
an order-book fill removes the transferred basis from the seller and adds it to
the buyer using a documented deterministic cost-basis rule. Reweight
transferred exposure using the buyer's topic score
rather than retaining the seller's score. A full exit must reduce the seller's
influence to zero, and the buyer's acquisition must replace—not duplicate—that
influence. Update aggregate outcome weights on every position change without
iterating over all bettors, emit the old and new weighted contributions, and
test partial sales, full exits, transfers, repeated trading, and score-snapshot
boundaries for double-counting or stale influence.

Keep this forecast signal and its influence accounting separate from
collateral-backed shares, AMM reserves, and redemption rights. Reputation may
change the displayed weighted forecast but must never multiply a payout, mint
uncollateralized redeemable shares, or weaken the rule that financial
liabilities remain fully collateralized. The frontend must clearly distinguish
the reputation-weighted signal from any collateral-derived market price.

### V5 — revised Requirement 5: reputation-weighted voting

V5 is a separately deployed candidate because deployed V4 is immutable.
It preserves V4's financial, collateral, order-book, forecasting, and reputation
accounting, but removes direct normal-case arbitrator resolution. Only
non-creator, non-arbitrator participants with current net signal basis and at
least five resolved forecasts plus `5e18` normalized evidence in the market topic
may vote.

The V5 registry reads the immutable V4 registry as a reputation source until an
account receives its first V5 observation, then stores that account's cumulative
score, evidence, and forecast count locally. This preserves credential history
without modifying V4 or moving any market position or liability.

Voting uses a one-day commit period followed by a one-day reveal period. The
commitment is domain-separated by market and voter. Revealed weight uses the
topic-score snapshot attached to each portion of current net exposure when that
exposure was acquired. Individual weights, the total voting weight, the cap, and
quorum therefore use one consistent frozen snapshot basis. A single voter is
capped at 20% of total market reputation-weighted exposure, and
revealed capped weight must meet a 30% quorum, so one wallet cannot resolve a
market alone. Anyone may tally a unique leading outcome; ties and insufficient
quorum do not resolve the market.

Tally opens a one-day dispute window. Any voter who revealed may raise one
dispute, after which only the independent arbitrator selects the final outcome.
If nobody disputes, anyone may finalize the provisional outcome after the
window. If voting or dispute resolution stalls, anyone may cancel after the
commit, reveal, dispute, and one-hour grace periods. Settlement remains
pull-based and reputation changes vote influence only—it never changes shares or
the one-smallest-unit redemption rule.

The evidence threshold, topic isolation, economic exposure, commit-reveal
secrecy, quorum, and individual cap mitigate low-cost Sybil identities, copying,
front-running, and whale dominance but cannot prove one-human-one-account. V5
was deployed to Sepolia from commit
`dede8737d61df81ae5a6fe0cb211a12de260edef`. Its three live-test markets were
created on September 8, 2026, but their multi-day voting windows expired before
the matrix completed. V5 is retained for historical inspection and is not the
default for new creation; V7 supersedes it as the validated voting baseline.

### V6 — failed immutable Sepolia deployment

V6 preserved V5-compatible financial behavior with ten-minute voting periods,
but its registry queried V5's raw `reputations` mapping. The intended voters'
credentials were inherited by V5 from V4 and were visible only through V5's
legacy-aware accessor, so V6 reported both voters as ineligible and no live vote
could be broadcast. All three markets were permissionlessly cancelled, every
participant and creator liability was pulled, and final collateral balances are
zero.

V6 remains disabled and must not be redeployed with different semantics under
the same version. V7 is its separately versioned correction and the active
validated baseline. Historical V1.1–V6 state remains accessible without being
migrated or reinterpreted.

### V7 — active validated Sepolia baseline

V7 preserves V6's V5-compatible financial, collateral, order-book,
forecasting, reputation, and voting behavior, including its four ten-minute
lifecycle periods. Its separately deployed registry corrects V6's nested
credential lookup by calling V5's legacy-aware `reputationOf` accessor, which
exposes credentials inherited from V4 without modifying or migrating V4, V5,
or V6 state.

V7 was deployed to Sepolia from commit
`5a5bbf727673fad40bef0cb2df9a60a859fedffd`. Its accelerated three-market live
matrix completed an undisputed native-ETH resolution, a disputed kSGD
resolution decided by the named arbitrator, and a permissionless cancellation
after a stalled vote. The workflow also covered opposing primary purchases, a
partial secondary sale, seller-proceeds withdrawal, commit-reveal voting,
reputation finalization, participant claims, and creator remainders.

Final reads showed two Resolved markets and one Cancelled market, zero residual
ETH and V7 kSGD collateral, and no unclaimed creator remainder. V7 is therefore
the active baseline for new demonstrations, market creation, and live testing;
V1.1–V6 remain immutable and available only for version-aware historical access
and settlement.

## Security and environment

An RPC credential and five disposable Sepolia private keys were previously
pasted into a conversation. Never reproduce their values in chat, commands,
logs, files, PRs, or commits. Treat those wallets as compromised; they must never
hold mainnet funds or valuable assets.

The secret-manager variable names are:

- `SEPOLIA_RPC_URL`
- `DEPLOYER_PRIVATE_KEY`
- `CREATOR_PRIVATE_KEY`
- `ARBITRATOR_PRIVATE_KEY`
- `PARTICIPANT_ONE_PRIVATE_KEY`
- `PARTICIPANT_TWO_PRIVATE_KEY`

Every versioned deployment script reads `DEPLOYER_PRIVATE_KEY`. The other four
role-specific keys keep market creation, arbitration, and participant actions
separate during V5–V7 eligibility checks and lifecycle testing; no script uses a
generic `PRIVATE_KEY` variable.

`NEXT_PUBLIC_SEPOLIA_RPC_URL` is browser-visible and may contain only a
credential-free public endpoint. Never expose the authenticated deployment RPC
through a `NEXT_PUBLIC_` variable.

No new signed transactions are authorized by this handoff. For each V2, V3, or
V4 deployment, perform a read-only preflight and obtain explicit authorization
plus a maximum aggregate Sepolia-ETH spend before signing or broadcasting.

## Repository workflow

- Repository path: `/workspace/SC4053`.
- Keep exactly two repository branches: `main` and `work`. Do not create any
  feature, Codex, release, or other additional branch.
- Make every implementation and documentation change on the existing `work`
  branch, merge `work` into `main` through a pull request, and synchronize
  `work` with `main` before starting the next change.
- Inspect all applicable `AGENTS.md` files.
- Confirm no secret, credentialed URL, `.env.local`, Foundry cache, or broadcast
  secret is tracked.
- Run the complete validation suite before and after implementation:

  ```bash
  npm ci
  npm run format:check
  npm run lint
  npm run typecheck
  npm run test
  npm run contracts:compile
  npm run contracts:test
  npm run build
  ```

- Record only public deployment metadata: chain ID, source commit, contract
  addresses, wallet public addresses, transaction hashes, blocks, timestamps,
  Etherscan links, frontend screenshots, verification status, and a
  requirement-by-requirement result table.
- Update `README.md` for setup, behavior, version support, or public deployment
  changes, then commit and create or update a pull request.
