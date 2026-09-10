# V5 Sepolia deployment and live test

## Deployment

V5 source commit `dede8737d61df81ae5a6fe0cb211a12de260edef` was deployed to Sepolia on September 8, 2026. V5 remains an unaudited testnet demonstration. The deployment is independent of every V1–V4 contract and does not migrate or reinterpret any earlier market, position, reputation record, or liability.

- Factory: [`0x3Fa9dBe06aCF6027F7A159c327869bd012dB8204`](https://sepolia.etherscan.io/address/0x3Fa9dBe06aCF6027F7A159c327869bd012dB8204)
- Topic reputation registry: [`0xC0D159E4deB11175d78B5D4303F87CD2C2D38085`](https://sepolia.etherscan.io/address/0xC0D159E4deB11175d78B5D4303F87CD2C2D38085)
- Market deployer: [`0x6EeBdd87f846b0b6642a85772D2d449D5E1fF32A`](https://sepolia.etherscan.io/address/0x6EeBdd87f846b0b6642a85772D2d449D5E1fF32A)
- Kronosight Test SGD: [`0x78939d6f256f3AaB8Bee252139cc16c29fA30dd8`](https://sepolia.etherscan.io/address/0x78939d6f256f3AaB8Bee252139cc16c29fA30dd8)
- Deployer and initial owner: `0xE6c918316412436194b27c807DC885BFaAbcAa85`
- Block: `11659525`
- Timestamp: `2026-09-08T06:56:24Z`
- Chain ID: `11155111`
- Explorer source verification: not submitted.

The read-only preflight estimated 10,391,385 gas and `0.02219960074143795` ETH. The successful deployment used 7,944,609 gas and cost `0.008870672642035533` Sepolia ETH. This amount counts toward the authorized aggregate cap of `0.15` Sepolia ETH, which also covers the Technology voter-qualification activity and the pending V5 live-test transactions.

## Runtime verification

Read-only calls after deployment confirmed:

- all four deployed addresses contain runtime bytecode;
- the factory and registry owners and market-deployer owner are the expected deployer;
- the factory references the deployed registry and market deployer, while both the registry and market deployer reference the factory;
- the V5 registry reads legacy reputation from the immutable V4 registry at `0x9999aCa3215a4E3a3E196c875f557FF389e325Fa`;
- Politics, Sports, Economics, and Technology are enabled;
- the deployed kSGD token uses six decimals, has a fixed supply of `1,000,000 kSGD`, and is enabled by the factory; and
- `marketCount()` was zero immediately after deployment.

The two intended Technology voters were checked directly against the V4 registry. Each has five resolved Technology forecasts and more than `5e18` normalized evidence, satisfying the inherited V5 reputation thresholds before acquiring V5 market exposure. Four additional qualification markets augmented the original Technology market, submitting 32 transactions that used 17,592,360 gas and cost `0.018665055192831857` Sepolia ETH. Together with deployment, tracked spend under the `0.15` ETH authorization is `0.027535727834867390` ETH, leaving `0.122464272165132610` ETH before the pending live matrix.

## Transaction manifest

All eleven deployment and configuration transactions succeeded in block `11659525`:

| Action                    | Transaction                                                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Deploy V5 registry        | [`0xaae46c…ffcd8`](https://sepolia.etherscan.io/tx/0xaae46cb604f4a66ba9383db4d571af99656176db31e634158fee3fc5ca2ffcd8)  |
| Enable Politics           | [`0x6fbfb4…99045`](https://sepolia.etherscan.io/tx/0x6fbfb4ae135338810446aa968305c6c6aa2e5e55154e374659d623f4cd099045)  |
| Enable Sports             | [`0x0050e3…83fdc`](https://sepolia.etherscan.io/tx/0x0050e3e4656557d2b9e01b26c97be1371b0479a16d9d1c4d3e590c11ec283fdc)  |
| Enable Economics          | [`0x3b552b…ba88e`](https://sepolia.etherscan.io/tx/0x3b552b76ec78b25284b12e72527f2f6de43fa7d3ec0a7739e13f6731e1dba88e)  |
| Enable Technology         | [`0xc7fb8a…c3ef4`](https://sepolia.etherscan.io/tx/0xc7fb8ad4a541905ea7dec18fe5f4727317bbc02e9d8394f891a8b836aa6c3ef4)  |
| Deploy kSGD               | [`0x2d9828…f60b7`](https://sepolia.etherscan.io/tx/0x2d9828baff5393ed78864ea92322b797edc19518189004becf0d6b59168f60b7)  |
| Deploy market deployer    | [`0xa5b0b7…860b2`](https://sepolia.etherscan.io/tx/0xa5b0b7472f63f8c4ea8023b9ef513f322478b92a927852db28017e37179860b2)  |
| Deploy factory            | [`0x06bdfd…841aa`](https://sepolia.etherscan.io/tx/0x06bdfd76db5325bc3fbe7295d994d6c191ae4a2f4109946aaf95db70cd6841aa)  |
| Configure market deployer | [`0xd03cd1…e686d1`](https://sepolia.etherscan.io/tx/0xd03cd1d5db8b930de31efbc9dba2d033e0daea919cc49848840b5840d7e686d1) |
| Configure registry        | [`0x2a314d…fcc1e2`](https://sepolia.etherscan.io/tx/0x2a314d370ff965e26e2a5547f1af888a07f45d0daa3fe6b1fa48897b9bfcc1e2) |
| Enable kSGD               | [`0xddce22…0242a9`](https://sepolia.etherscan.io/tx/0xddce2286b3f07aa831e7c23d05ff4ce8626d28baddaa8babe3353b718a0242a9) |

## Live validation in progress

The three live-test markets were created and funded on September 8, 2026 using
the one-shot `LiveTestV5Setup` script:

- Native undisputed-vote market:
  [`0xCdAfe1db90100240b7Cd4246E8CF7dE86f7cF3E6`](https://sepolia.etherscan.io/address/0xCdAfe1db90100240b7Cd4246E8CF7dE86f7cF3E6)
- kSGD disputed-vote market:
  [`0x190df47Eb7Bc44D269cd32131F7e222770E0901F`](https://sepolia.etherscan.io/address/0x190df47Eb7Bc44D269cd32131F7e222770E0901F)
- Native stalled-vote cancellation market:
  [`0x06Ff9cd590e174b733CeB3D2b9E93EaB1Fb3381c`](https://sepolia.etherscan.io/address/0x06Ff9cd590e174b733CeB3D2b9E93EaB1Fb3381c)

All three markets close at `2026-09-08T10:46:12Z` and begin resolution at
`2026-09-08T11:01:12Z`. The setup submitted 18 successful transactions, used
14,604,641 gas, and cost `0.015287955569387331` Sepolia ETH. Gross native
liquidity, purchases, and the order payment total
`0.000420833333333333` ETH, making conservative setup spend
`0.015708788902720664` ETH. Aggregate tracked spend is therefore
`0.043244516737588054` ETH of the authorized `0.15` ETH cap.

Read-only post-setup checks found `marketCount() == 3`, `Open` status on each
market, exact collateral of `0.0002 ETH`, `120 kSGD`, and `0.0002 ETH`, and zero
pending seller proceeds after the native secondary fill and pull withdrawal.

The remaining multi-day matrix must exercise an undisputed native-ETH vote, a
disputed kSGD vote with arbitrator fallback, and permissionless cancellation of
the stalled-vote market. Each market must settle through pull payments and
finish with zero residual collateral and proceeds. Until that matrix and a
frontend smoke test pass, V5 must not be enabled by default for general
creation.

## V5 reputation-weighted resolution voting

The revised Requirement 5 is implemented in separately versioned V5 contracts;
it does not mutate or reinterpret deployed V4 markets. V5 retains V4 trading,
collateral, forecasting, reputation updates, and pull settlement, but replaces
ordinary arbitrator resolution with this state machine:

1. **Commit (one day):** an eligible voter submits
   `keccak256(abi.encode(market, voter, outcome, salt))`. A replacement commit is
   allowed before the window closes. The voter must preserve the 32-byte salt.
2. **Reveal (one day):** the voter publishes the outcome and salt. A valid reveal
   receives the participant's frozen reputation-weighted net exposure: each
   position portion retains the topic-score snapshot taken when it was acquired.
   The same frozen snapshot basis is used for individual weights, the 20% cap,
   and the total against which quorum is measured.
3. **Tally:** anyone may tally when revealed capped weight reaches the 30% quorum,
   which cannot be met by one capped voter. The leading outcome must be unique; a
   tie or insufficient quorum cannot resolve financial liabilities.
4. **Dispute (one day):** a voter who revealed may challenge the provisional
   outcome. An undisputed result becomes permissionlessly final after the window;
   the nominated independent arbitrator chooses the outcome only when disputed.
5. **Liveness fallback:** if voting or dispute resolution stalls, anyone may
   cancel after the commit, reveal, dispute, and one-hour grace periods. Refunds
   remain based on current-holder cost basis.

Only non-creator, non-arbitrator participants with net signal basis, at least
five prior resolved forecasts, and at least `5e18` normalized evidence in the
market topic are eligible. Topic isolation,
the evidence threshold, economic exposure, commit-reveal secrecy, quorum, and the
20% individual cap raise the cost of Sybil and copying attacks; they do not prove
one-human-one-account identity. V5 therefore remains an unaudited Sepolia-only
candidate whose public live voting matrix is pending. Configure the deployed factory through
`NEXT_PUBLIC_V5_FACTORY_ADDRESS`; when present, it becomes the default creation
factory while every V1–V4 factory remains discoverable.

The V5 registry reads an account's existing score, evidence, and observation
count from the immutable V4 registry until that account receives its first V5
update; it then stores the cumulative state locally. Set
`V4_REPUTATION_REGISTRY` to the verified V4 registry for deployment so established
history is not reset. This is a read-only continuity mechanism, not a migration
of V4 markets or liabilities.

The public V5 live-test setup created an undisputed native-ETH voting market at
`0xCdAfe1db90100240b7Cd4246E8CF7dE86f7cF3E6`, a disputed kSGD voting market at
`0x190df47Eb7Bc44D269cd32131F7e222770E0901F`, and a stalled-vote cancellation
market at `0x06Ff9cd590e174b733CeB3D2b9E93EaB1Fb3381c`. The setup script is retained
only as an auditable record and must not be broadcast again. Continue the
multi-day lifecycle from those existing markets; see the deployment and live-validation sections above for timestamps, spending,
and current status.
