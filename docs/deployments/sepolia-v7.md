# V7 Sepolia deployment and accelerated live test

## Status

V7 is the current separately versioned candidate. It corrects V6's nested legacy
credential lookup by reading V5's legacy-aware `reputationOf` accessor and keeps
the four ten-minute accelerated lifecycle periods. No V7 deployment has been
broadcast yet.

## Required preflight record

Before broadcast, record the reviewed source commit, deployer, V5 legacy
registry, predicted registry/token/market-deployer/factory addresses, bytecode
and ownership checks, intended-voter credential comparisons, gas estimate, and
conservative full-matrix spend estimate. A successful read-only preflight is not
broadcast authorization.

## Planned three-market matrix

1. An undisputed native-ETH voting market, including a secondary share sale and
   pull-based seller proceeds.
2. A disputed kSGD voting market resolved only by its named arbitrator.
3. A stalled/no-quorum native market reaching permissionless cancellation.

Each phase must be simulated before broadcast. The final report must include all
transaction hashes, lifecycle timestamps, gas and gross collateral accounting,
repeat-claim rejection, and zero remaining market collateral and proceeds.
