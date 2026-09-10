# Sepolia V4 deployment report

[Back to the deployment index](README.md) · [Back to the project README](../../README.md)

## Deployment and live test

V4 source commit `50295fce04fd5edc01227057002d36eb36bd76cc` was deployed and exercised on Sepolia on September 7, 2026. The independently versioned contracts are the [`PredictionMarketFactoryV4` factory](https://sepolia.etherscan.io/address/0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2), [`TopicReputationRegistryV4` registry](https://sepolia.etherscan.io/address/0x9999aCa3215a4E3a3E196c875f557FF389e325Fa), and fixed-supply [`KronosightTestSGD` token](https://sepolia.etherscan.io/address/0x5238813439963FdafeF1A5eb18C722CD8De72140). Deployment completed in block `11651888` at `2026-09-07T04:36:12Z`. Runtime reads found 22,636 bytes at the factory, 3,239 bytes at the registry, and 1,235 bytes at the token. The deployer owns the factory and registry, the registry points to the V4 factory, kSGD is enabled with six decimals, and Politics, Sports, Economics, and Technology are enabled. Explorer source-code verification has not been submitted.

On September 8, 2026, four additional low-value Technology markets qualified both intended V5 voters using the already-deployed immutable V4 contracts. Together with the original Technology market, each voter now has five resolved Technology forecasts. Direct registry reads reported `5.200040625e18` evidence for participant one and `5.200059375e18` for participant two, so both exceed V5's `5e18` evidence threshold. The additional qualification activity used 17,592,360 gas across 32 transactions and cost `0.018665055192831857` Sepolia ETH. Its market addresses are `0x40bB2D81b824B63631641b95b592499F9aC07F86`, `0x6d2e3137EdFFE04D85AB68EF70B30fA80325ce9b`, `0x21fF611aD05E4D8Cac90c488a2E1D71328A2a718`, and `0x355Caff42F73E72D77c8cFd56D92E1F0fE9d63Ec`.

- The [Technology native-resolution market](https://sepolia.etherscan.io/address/0x1A48970776b453d34b2D2A9288B66DcE93cd6939) covered opposing primary purchases, a secondary share transfer, pull-based seller proceeds, arbitrator resolution, permissionless reputation finalization for both participants, claims by both current winning holders, and creator settlement. It finished Resolved with outcome zero winning, `VERSION() == 4`, zero ETH balance, and zero pending proceeds.
- The [Economics kSGD-resolution market](https://sepolia.etherscan.io/address/0xc80C54985499373F63f93Fb174D560Cb6aD5638D) covered token distribution, factory and market allowances, opposing token purchases, arbitrator resolution, permissionless reputation finalization for both participants, the winning participant claim, and creator settlement. It finished Resolved with outcome one winning, `VERSION() == 4`, zero kSGD balance, and zero pending proceeds.
- Both reputation-weighted forecasts normalized to exactly `1e18` and froze at 50%/50%. The native winning forecaster recorded a `1e18` Technology score with `0.000040625e18` evidence; the token winning forecaster recorded a `1e18` Economics score with `10e18` evidence. Each registry record reports one observation.
- The run submitted 35 successful transactions. One additional token sell-order creation reverted because its expiry became invalid as the short live-test trading window closed; it created no order and changed no market state. The native order-book path succeeded, while token secondary transfers remain covered by the local V4 lifecycle suite rather than claimed as a successful public-network check.
- Including that reverted attempt, actual gas cost was `0.017426592133637421` Sepolia ETH. Gross native liquidity, primary purchases, and the native order payment were `0.0002078125` ETH, making conservative gross spend **`0.017634404633637421` Sepolia ETH**, below the explicitly authorized `0.075` ETH cap. Gross token liquidity and purchases were `120 kSGD`; the three initial wallet distributions moved an additional `3,000 kSGD` of economically worthless test tokens.

Configure `NEXT_PUBLIC_V4_FACTORY_ADDRESS=0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2` while retaining every configured V1–V3 factory.

<details>
<summary>Complete V4 public transaction manifest (35 successful, one reverted)</summary>

- Deployment and configuration: [`0xe969…f222`](https://sepolia.etherscan.io/tx/0xe969f5a74ad4f414649e35280ee6158453a7f90f33272949894e57c5a4b4f222), [`0xacba…09c9`](https://sepolia.etherscan.io/tx/0xacbabf9fdf5090468cec0bcaeca50388167e6505fb8ed696d345ebe2ad9a09c9), [`0xb282…c55e`](https://sepolia.etherscan.io/tx/0xb2823d75559629dcac472d6e0eceb424aa6737aaa173c0a06bb7b34d51e9c55e), [`0x15b2…2300`](https://sepolia.etherscan.io/tx/0x15b240ef403d628b8b78f842e51852f84c2cb8895147ffdaf559b4c3f6d92300), [`0x0496…f5e7`](https://sepolia.etherscan.io/tx/0x0496281b3e329f5562e2496f0c6a42747274608d66fd335711ceb88281e7f5e7), [`0x109f…d9ca`](https://sepolia.etherscan.io/tx/0x109ff87270d17761caf6b8018bb25d87b98ab637a4accb407c474c868498d9ca), [`0xadc7…c354`](https://sepolia.etherscan.io/tx/0xadc7225767b461fb450ccb56909c46be16933a3113924d378f013407100ac354), [`0x74b9…a690`](https://sepolia.etherscan.io/tx/0x74b9ff4e39b5f9f42ba4c368018d2894225bda23202ff5d41290d8b37620a690), [`0xa77f…519b`](https://sepolia.etherscan.io/tx/0xa77fd3571ac7032e018d38d978549de2b595d243429eb2511eee0b7f3d30519b).
- Token distribution, allowances, and market creation: [`0x9231…566f`](https://sepolia.etherscan.io/tx/0x923130c8082e5e39ae11b248d06129b9f83e7ff91a4308ccdc6b131fd95c566f), [`0x0560…2f96`](https://sepolia.etherscan.io/tx/0x05602405e8be5d177f000654aabd2b0ec2938db67c695c7e61e614ce002e2f96), [`0x261a…35dd`](https://sepolia.etherscan.io/tx/0x261aec2593a2f40f55c94e71750345ef14c84dc5f2b43b99092326aca52a35dd), [`0x4ae7…1cec`](https://sepolia.etherscan.io/tx/0x4ae7ee6d5d1ccb0c71bf8698dbf35cffc8f5c90a33ab0672680d3dcdbfca1cec), [`0x116f…d1fd`](https://sepolia.etherscan.io/tx/0x116fe164ccf4d6137fa823dc71fc6f6c2e7041ad839c59369d4d9655b9f8d1fd), [`0x768a…74ea`](https://sepolia.etherscan.io/tx/0x768ad8e45c7f4f4a2b975f1cb8a483ba42baa9333078a08c27371d4cf4bd74ea), [`0x8806…af96`](https://sepolia.etherscan.io/tx/0x88060e35fef89fb1162cfc7989bd30e6c5f315ddc1db92737ca943774534af96), [`0xed71…0ea1`](https://sepolia.etherscan.io/tx/0xed71ae4bdefc1b0e38a9c6e2e56bce3bea401d44417d1d6efffc6c4fa54b0ea1).
- Primary and secondary trading: [`0xe0e5…6b2f`](https://sepolia.etherscan.io/tx/0xe0e57346221135907f8376f98196ddba8abd5d2bc59ddc3ebf27f79b24a26b2f), [`0xe43b…1a9`](https://sepolia.etherscan.io/tx/0xe43b09b930c3b82f9418767cabd158540d8a8997b1fcc160832e24dcb35061a9), [`0xc9bf…b6b7`](https://sepolia.etherscan.io/tx/0xc9bf57277cad1dc7f6532a4231ff5c4202b88dc105ff917de89592a70ca2b6b7), [`0x62c2…1f17`](https://sepolia.etherscan.io/tx/0x62c24a5bec4073db81800cf4581e85aebd369eb2d10062438fc3b86cc4031f17), [`0x222a…58ab`](https://sepolia.etherscan.io/tx/0x222aa586dea77cb6a40604b4fd59a9f063383c13c584cd3bda5e94b9147058ab), [`0x10bf…db7`](https://sepolia.etherscan.io/tx/0x10bf0a1ba105f7992990e61881e43013dff0ba53c235af02642cfff674f54db7), [`0xc04e…1806`](https://sepolia.etherscan.io/tx/0xc04ebf70da76ab41bbb8df96a1f3ab80f21e9a8497190a74a4d373fb06a71806). The expired token-order attempt [`0xf621…3100`](https://sepolia.etherscan.io/tx/0xf6217fddbf62e00ccbd64a16a9c928adf592d713139b6366a7509d7a166c3100) reverted.
- Resolution and reputation finalization: [`0x9d6a…72dd`](https://sepolia.etherscan.io/tx/0x9d6ad1698bca8f4a956605cae79bde76c2bd9ed1f4460279fe4990c5b32f72dd), [`0xf895…1c77`](https://sepolia.etherscan.io/tx/0xf8955b7530002ece16d33f92c7188eb5f88c320f44e1362babd7031d35c81c77), [`0x6d1d…84b8`](https://sepolia.etherscan.io/tx/0x6d1d465d4f04bcc071b96ed1e14d32318c495778ed64c3a2aa801dd78ab084b8), [`0x4574…c47b`](https://sepolia.etherscan.io/tx/0x4574c23a99704f375bc616282880adb71c97efc443f7ac39591aca7173cfc47b), [`0xb817…2878`](https://sepolia.etherscan.io/tx/0xb81709177847d540451d4b48cc80c0d3c3fdc2d2e276e142779333b6c83e2878), [`0x2060…7143`](https://sepolia.etherscan.io/tx/0x2060f99464d7288b250e24d982d76d33851943a56c6280ebf5a9620655697143).
- Participant and creator settlement: [`0xeef3…43f4`](https://sepolia.etherscan.io/tx/0xeef3c65598243a9e67d09ba9e0ec1d680ba4d35be0be44c1336f3bcd4dfa43f4), [`0x58a9…efa0`](https://sepolia.etherscan.io/tx/0x58a9526d4bdc29b7c4d06f30c6c6b8fd77742283cd2c05867325d7f4b568efa0), [`0x7f38…ea8f`](https://sepolia.etherscan.io/tx/0x7f3839a276f1d59e9b97c7b96b8fa4d5284812dd4081c1b9d11d732fce2bea8f), [`0x7443…9f0b`](https://sepolia.etherscan.io/tx/0x74439c6ab5ea4a08506e470ec91fdcf066720c2c8bbefc03a193156ac2a39f0b), [`0x88b4…e226`](https://sepolia.etherscan.io/tx/0x88b4cb247936e9f82e92ecc723a065eea214d496f736f4df5fa034406d24e226).

</details>

## V4 topic reputation

V4 is an independently deployed extension of V3. It preserves native and
allowlisted ERC-20 collateral, the sell-only order book, and pull settlement,
while adding a separate reputation-weighted forecast signal. V4 is deployed
independently and must not replace or hide any configured V1–V3 factory.

Every V4 market has one immutable enabled topic. A new account begins with a
neutral `0.5e18` topic score. When a resolved participant's result is finalized,
the market converts their final net stake distribution into a multiclass Brier
observation. Evidence is normalized to 18 decimals and capped at `1,000e18` per
market; the registry rejects a second observation for the same market and
account. Scores are bounded below by `0.1e18`, and five distinct resolved
forecasts are required before the UI should describe a score as established.
Creator and arbitrator exposure cannot earn reputation. Finalization is
permissionless, one-time, and independent from financial claims, so resolution
never loops over bettors.

A purchase snapshots the buyer's current topic score for the acquired stake
basis. A secondary fill proportionally removes basis and weighted contribution
from the seller, then weights the transferred basis with the buyer's current
score. A final full exit transfers all rounding remainder, leaving no stale
seller influence. The resulting probabilities sum outcome contributions and
normalize them to `1e18`, falling back to equal weights when there is no
participation. This signal freezes when trading closes and never changes shares,
quotes, collateral, cancellation refunds, or redemption payouts.

The version-aware frontend discovers V4 factories alongside V1–V3, lets creators
choose one of the four enabled topics, supports both collateral modes and the
inherited order book, and labels the reputation-weighted forecast separately
from the collateral-derived market probability. Connected participants can view
their topic score and evidence state and permissionlessly finalize their own
eligible observation after resolution. The verified Sepolia deployment uses
factory `0xA46FC5604B6Faca3db1441961EBDb1f3cf7ED2b2`, registry
`0x9999aCa3215a4E3a3E196c875f557FF389e325Fa`, and kSGD token
`0x5238813439963FdafeF1A5eb18C722CD8De72140`; configure the factory through
`NEXT_PUBLIC_V4_FACTORY_ADDRESS` while retaining every V1–V3 factory.

The initial topics are politics, sports, economics, and technology. Reproduce the
required read-only deployment preflight with:

```bash
bash scripts/forge.sh script script/DeployV4.s.sol:DeployV4 --rpc-url "$SEPOLIA_RPC_URL"
```

The command intentionally omits `--broadcast`. The public V4 deployment and live
test are complete; any additional deployment is a distinct operation and still
requires explicit authorization and a maximum Sepolia ETH spend before adding
`--broadcast`.

Use dedicated Sepolia-only wallets. Never use or commit a wallet that controls real assets. `SEPOLIA_RPC_URL` and the role-specific `*_PRIVATE_KEY` variables are consumed only by deployment and live-test tooling; browser-accessible configuration must use the `NEXT_PUBLIC_` variables. `NEXT_PUBLIC_SEPOLIA_RPC_URL` is optional and must only contain a credential-free public endpoint because Next.js embeds it in browser code.

### Local-only V4 validation

V4 can be validated without an RPC endpoint, private key, test ETH, or deployment.
The Foundry tests run against an in-process EVM and cover topic isolation and
administration, reputation bounds and evidence caps, native and token settlement,
disabled topics, fee-on-transfer rejection, signal freezing, secondary-transfer
rounding, and fuzzed influence conservation:

```bash
npm ci
npm run contracts:compile
npm run contracts:test -- --match-path test/PredictionMarketV4.t.sol
npm run contracts:test -- --match-path test/PredictionMarketV4Local.t.sol
```

`PredictionMarketV4Local.t.sol` runs the preserved order validation, self-fill
rejection, post-close escrow recovery, failed pull-payment restoration, and both
native and token resolution/cancellation paths directly against the V4 contracts.
The unfiltered contract command below additionally keeps every historical version's
own regression suite green; it is not a substitute for those V4-specific ports.
Run both contract layers and the frontend validation before considering V4 locally
releasable:

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run contracts:test
npm run build
```

These commands must not use `SEPOLIA_RPC_URL` or `--broadcast`. A developer who
needs a multi-transaction node smoke test may separately deploy to a disposable
localhost Anvil chain (chain ID `31337`) using only Anvil's generated accounts;
that smoke test is optional and does not replace the deterministic Foundry suite.
