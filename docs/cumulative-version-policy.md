# Cumulative version policy

Kronosight versions are cumulative product baselines, not mutable upgrades:
**V1.2 = A**, **V2 = A + B**, **V3 = A + B + C**,
**V4 = A + B + C + the original forecasting interpretation**,
**V5 = V4 + the revised voting requirement**,
**V6 = V5 + an accelerated ten-minute voting lifecycle**, and
**V7 = V6's intended behavior + corrected nested legacy credential lookup**.
Every new version preserves the preceding financial and safety behavior. Separate
immutable deployments remain necessary for rollback and liability isolation;
cumulative functionality does not permit moving positions or collateral between
versions.

- V1.1 and V1.2 provide the native-ETH primary market, with seven-day and
  one-hour cancellation grace periods respectively. V1.2 is the V1-family
  baseline carried into V2.
- V2 retains all V1.2 behavior and adds the sell-only peer-to-peer order book.
- V3 retains native-ETH markets and the complete V2 order book while adding
  supported ERC-20 collateral as an additional per-market option.
- V4 retains every V3 market, trading, collateral, order-book, lifecycle, and
  settlement capability while adding topic-specific reputation and
  reputation-weighted signals.
- V5 retains V4 and replaces direct normal resolution with reputation-weighted
  commit-reveal voting. V4 remains historical and must never be relabelled as
  satisfying the revised Requirement 5.
- V6 retains V5's financial and voting rules while shortening the commit,
  reveal, dispute, and cancellation-grace periods to ten minutes each. Its
  immutable Sepolia deployment failed live voting because nested V4-to-V5
  credentials were not visible, so it remains historical and inspection-only.
- V7 retains the four ten-minute periods and corrects V6's credential lookup by
  reading V5 through its legacy-aware accessor. Its Sepolia deployment completed
  the full three-market live-test matrix, and all liabilities were settled.

A future version may remove prior behavior only through an explicit, separately
approved requirement change with migration and fallback consequences documented
before implementation. Its test suite must rerun the preceding version's
behavioral matrix against the new implementation, plus tests for the new feature.
