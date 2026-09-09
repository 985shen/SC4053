# V7 Sepolia deployment and accelerated live test

## Status

V7 is the current separately versioned candidate. It corrects V6's nested legacy
credential lookup by reading V5's legacy-aware `reputationOf` accessor and keeps
the four ten-minute accelerated lifecycle periods. No V7 deployment has been
broadcast yet.

## Read-only preflight

The read-only Sepolia preflight passed from source commit
`1e415f4`. It used deployer `0xE6c918316412436194b27c807DC885BFaAbcAa85`
and immutable V5 registry `0xC0D159E4deB11175d78B5D4303F87CD2C2D38085`.
The deployment script compared both intended voters' complete Technology
reputation tuples and eligibility through V5 and the transient V7 registry; any
mismatch would have reverted the simulation.

- Predicted registry: `0xf7C18F4ae332b1f1cECCaf42bF376198e9FF6325`
- Predicted kSGD: `0xb4F201dff4e9605Cb25DbCfc809d13524Ff9c77F`
- Predicted market deployer: `0xd0122882e01EDfe05C241586ef1c0e1ea73a4e57`
- Predicted factory: `0xbF4aAeaAa4bc7c67365Da6E0deaF0580dba4f383`
- Estimated gas: `10,342,549`
- Estimated gas price: `2.081649922 gwei`
- Estimated deployment requirement: `0.021529566319131178 ETH`

The full deployment and live matrix should retain a conservative `0.15` Sepolia
ETH maximum, subject to explicit authorization. No transaction was broadcast;
the successful preflight is not authorization.

## Planned three-market matrix

1. An undisputed native-ETH voting market, including a secondary share sale and
   pull-based seller proceeds.
2. A disputed kSGD voting market resolved only by its named arbitrator. The two
   voters use 10 kSGD and 20 kSGD stakes so their inherited `1.0` and `0.1`
   scores clear quorum after the 20% per-voter caps.
3. A stalled/no-quorum native market reaching permissionless cancellation.

The setup script recomputes the token market's capped revealed weight and 30%
quorum from the live inherited scores before its first broadcast, reverting if
the plan cannot reach quorum. Each phase must be simulated before broadcast. The final report must include all
transaction hashes, lifecycle timestamps, gas and gross collateral accounting,
repeat-claim rejection, and zero remaining market collateral and proceeds.
