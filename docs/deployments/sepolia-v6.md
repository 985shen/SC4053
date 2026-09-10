# V6 Sepolia deployment and accelerated live test

## Deployment

V6 source commit `dd33759891e191acb39dc801ecb645d300acbc51` was deployed to Sepolia on September 8, 2026. V6 is an unaudited testnet demonstration, independently versioned from V1.1–V5, and does not migrate or reinterpret any earlier market, position, reputation record, or liability.

- Factory: [`0x730E222534325578d2898486449d51946e96050F`](https://sepolia.etherscan.io/address/0x730E222534325578d2898486449d51946e96050F)
- Topic reputation registry: [`0xC5cabE612296AD3e1AA05AD8bd9B57f0FAFC19cC`](https://sepolia.etherscan.io/address/0xC5cabE612296AD3e1AA05AD8bd9B57f0FAFC19cC)
- Market deployer: [`0x7AC8533C2b17C89AA6Accf82C8fF8F90e735a78B`](https://sepolia.etherscan.io/address/0x7AC8533C2b17C89AA6Accf82C8fF8F90e735a78B)
- Kronosight Test SGD: [`0xab4004e0bE6B6d2C7F05A6A5BDaCEC5870d96E07`](https://sepolia.etherscan.io/address/0xab4004e0bE6B6d2C7F05A6A5BDaCEC5870d96E07)
- Deployer and initial owner: `0xE6c918316412436194b27c807DC885BFaAbcAa85`
- Deployment block: `11662055`
- Chain ID: `11155111`
- Explorer source verification: not submitted.

The fresh read-only preflight estimated 10,384,920 gas and `0.02329250534524368` ETH. The successful deployment used 7,944,626 gas and cost `0.008547257819852296` Sepolia ETH.

## Accelerated live-test markets

The one-shot setup created and funded all three markets, completed opposing primary purchases, transferred half of voter one's native Yes position through the sell order book, and pulled the seller proceeds:

- Undisputed native market: [`0xaa37F0A1dB8E1f17F07e8744be4b6EB4BDC71CFb`](https://sepolia.etherscan.io/address/0xaa37F0A1dB8E1f17F07e8744be4b6EB4BDC71CFb)
- Disputed kSGD market: [`0x02f84327379216e540872592c86dE69Cb51eb757`](https://sepolia.etherscan.io/address/0x02f84327379216e540872592c86dE69Cb51eb757)
- Stalled-vote cancellation market: [`0x6D0d4D6a6F2decC119d83c8e57ee14C3F5a028f5`](https://sepolia.etherscan.io/address/0x6D0d4D6a6F2decC119d83c8e57ee14C3F5a028f5)
- Trading closes: `2026-09-08T16:33:24Z`
- Resolution and commit period begin: `2026-09-08T16:43:24Z`
- Reveal period begins: `2026-09-08T16:53:24Z`
- Tally becomes available: `2026-09-08T17:03:24Z`
- A stalled market becomes cancellable: `2026-09-08T17:23:24Z`

Setup used 10,224,718 gas and cost `0.015859461498913516` Sepolia ETH. Deployment plus setup gas, gross native collateral, purchases, and the secondary payment total a conservative `0.024827552652099145` ETH under the explicitly authorized `0.15` ETH aggregate cap.

Post-setup reads confirmed that the factory reports three markets and references
the expected V6 registry and market deployer. Every market reports `VERSION() ==
6`, Open status, and the shared deadlines above. The native markets each hold
exactly `0.0002 ETH`; the token market holds exactly `120 kSGD`. Both voters are
eligible through the immutable V5 Technology reputation source: voter one has a
`1e18` score, `5.200040625e18` evidence, and five forecasts; voter two has a
`0.1e18` score, `5.200059375e18` evidence, and five forecasts. A read-only
preflight also confirmed that committing before `resolutionTime` reverts with
`VotingUnavailable`.

## Live-test result: voting blocked

The V6 voting matrix failed safely before any vote transaction was broadcast.
The V6 registry reports both intended voters as ineligible with zero visible
evidence and forecast counts. It reads the V5 registry's raw `reputations`
mapping, while their established credentials are inherited by V5 through its
legacy-aware `reputationOf` accessor. The deployed V6 registry therefore cannot
see those nested legacy credentials. This immutable limitation must not be
patched or reinterpreted in place.

All three markets were permissionlessly cancelled after their liveness
deadlines. Both participants pulled their refunds from every market and the
creator pulled every remainder. Recovery used 684,696 gas and cost
`0.000760804850752382` Sepolia ETH. Final reads showed zero ETH and zero V6 kSGD
at all three markets. Deployment, setup, and recovery consumed a conservative
aggregate `0.025588357502851527` ETH under the authorized `0.15` ETH cap.

V6 remains immutable, documented, and disabled. A correction requires a
separately versioned successor whose registry deliberately reads V5's
legacy-aware accessor, regression coverage for the nested credential chain, a
new deployment preflight, and explicit authorization.

### Recovery transactions

- Cancellations: [`0x7a3401…b51bb`](https://sepolia.etherscan.io/tx/0x7a3401be8fc1beb1a803df0d66c26154a5056f495622001c667eae15be0b51bb), [`0x1c38d6…ef8a8`](https://sepolia.etherscan.io/tx/0x1c38d6ee39e0f408511c26a79c9fa77ce5b39be9875033fd31a723960c5ef8a8), [`0x85e939…30d8`](https://sepolia.etherscan.io/tx/0x85e939df5c19f860bbe5b227a601145e3880be63b666ab5996cca732bd7a30d8).
- Participant one refunds: [`0x31a520…c10f`](https://sepolia.etherscan.io/tx/0x31a5201a5adbe53c46f44575970fbcfb763728d49590db70b1b19ba6619ec10f), [`0x35369c…ec8b8`](https://sepolia.etherscan.io/tx/0x35369c20f427ac36ff8e6a765c6ed21226c7b0ca45007626d1268727997ec8b8), [`0x2fb4cd…3cd73`](https://sepolia.etherscan.io/tx/0x2fb4cd38150d023954a53cf07b738264a2b43f8703a26c21cacacf115af93c2f).
- Participant two refunds: [`0xdbb8b1…3eb66`](https://sepolia.etherscan.io/tx/0xdbb8b16e4de415c48dde434fce1056495d4a74dd1b239a5148bba878a233eb66), [`0x7ffd7d…37e9c`](https://sepolia.etherscan.io/tx/0x7ffd7df71f6cc4b8fabbcdfc0be1499b4e2d916c9c45f3014fdda72f38037e9c), [`0x887288…ab22`](https://sepolia.etherscan.io/tx/0x887288dadc92cbc33baed5dccd4fd2ed229675bafa35dfdc56cdbe77ab61ab22).
- Creator remainders: [`0xb77a07…a9c0`](https://sepolia.etherscan.io/tx/0xb77a07ed3b11eb613c7ac01c2acbf05f73be220884001069fd86ce5a14b3a9c0), [`0xfdb2cb…bb0`](https://sepolia.etherscan.io/tx/0xfdb2cb5ad02fc621cd1922e60ebbe2a2ad60e61755112603180fd22733836bb0), [`0x3849c4…a175`](https://sepolia.etherscan.io/tx/0x3849c40fc85871c7bca778f292f3df64d40f9c30e3d9ec066280596562c7a175).

## V6 accelerated voting candidate — failed live validation

V6 is a separately versioned local candidate that preserves V5's financial,
order-book, collateral, reputation, voting, dispute, and pull-settlement rules.
It changes `VERSION()` to `6` and shortens the commit, reveal, dispute, and
cancellation-grace periods to ten minutes each so all three live-test paths can
finish in approximately one hour. Its registry reads the immutable V5 registry
as its legacy reputation source; this is credential continuity, not migration
of V5 markets or liabilities. V6 was deployed independently to Sepolia from commit
`dd33759891e191acb39dc801ecb645d300acbc51`, but live validation found that its
registry cannot carry credentials through the nested V4-to-V5 legacy path. No
vote was broadcast; all three markets were cancelled and fully settled with
zero residual collateral. V6 remains disabled, and any correction must use a
separately versioned successor.

The historical local matrix is recorded in
[the V6 local validation report](../testing/v6-local.md), and the public failure and complete settlement evidence are recorded above.
`NEXT_PUBLIC_V6_FACTORY_ADDRESS` must remain empty in normal configuration so
the failed deployment cannot receive new markets. Its address may be configured
temporarily only for read-only inspection of the historical markets.
