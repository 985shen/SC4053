# V6 local validation

V6 is an independently versioned, local-only accelerated voting candidate. It
preserves V5 market, collateral, order-book, reputation, resolution, and pull
settlement behavior while setting the commit, reveal, dispute, and cancellation
grace periods to ten minutes each. `DeployV6` reads the immutable deployed V5
registry through `V5_REPUTATION_REGISTRY`; it does not migrate V5 state or
liabilities.

## Current validation

The focused V6 suite contains all twelve copied V5 voting and settlement
regressions plus an explicit assertion for the four ten-minute periods. The
initial focused run passed all thirteen tests. A V6 Sepolia deployment remains
unauthorized until a read-only preflight is reviewed and a maximum aggregate
Sepolia-ETH spend is explicitly approved.

## Sepolia preflight

The read-only Sepolia preflight completed without broadcasting. It used the
deployed V5 registry as the legacy reputation source, estimated 10,384,920 gas
and `0.02054194045898904` Sepolia ETH, and predicted these independent V6
addresses:

- registry: `0xC5cabE612296AD3e1AA05AD8bd9B57f0FAFC19cC`;
- kSGD: `0xab4004e0bE6B6d2C7F05A6A5BDaCEC5870d96E07`;
- market deployer: `0x7AC8533C2b17C89AA6Accf82C8fF8F90e735a78B`;
- factory: `0x730E222534325578d2898486449d51946e96050F`.

No signed transaction is authorized by this preflight. Broadcasting still
requires an explicit maximum aggregate Sepolia-ETH cap that covers deployment,
the three-market setup, and the accelerated lifecycle.
