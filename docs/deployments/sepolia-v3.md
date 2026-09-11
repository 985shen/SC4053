# Sepolia V3 deployment report

[Back to the deployment index](README.md) · [Back to the project README](../../README.md)

## Deployment and live test

V3 source commit `34f51b699d836797b07a12e51ff06cab5a262f47` was deployed and exercised on Sepolia on September 5, 2026. The independently versioned unified factory is [`0xB60cEb9a8393E3E8e5876f58bEc4f2Fa3E893b64`](https://sepolia.etherscan.io/address/0xB60cEb9a8393E3E8e5876f58bEc4f2Fa3E893b64), and the fixed-supply demonstration token is [`0x90A780DC9047F336b27F975D9dB59Fcbdd91600f`](https://sepolia.etherscan.io/address/0x90A780DC9047F336b27F975D9dB59Fcbdd91600f). Deployment completed in block `11642029` at `2026-09-05T18:19:24Z`. Runtime reads found 18,408 bytes at the factory and 1,235 bytes at the token. The deployer is the factory owner, the pending owner is zero, kSGD is enabled with six decimals, and the token reports the expected name, symbol, `1,000,000 kSGD` fixed supply, and deployer allocation. Explorer source-code verification has not been submitted.

- The [native resolution market](https://sepolia.etherscan.io/address/0x99024197e25ADa33e4795AbE05Af2b4Ddc3837d9) covered opposing primary purchases, partial and complete secondary fills, seller order cancellation, pull-based proceeds, post-close order recovery, read-only deadline and authorization failures, arbitrator resolution, claims by both current winning holders, and creator settlement. It finished Resolved with outcome zero winning, zero ETH balance, zero pending proceeds, one cancelled order, one recovered order, and two secondary fills.
- The [kSGD cancellation market](https://sepolia.etherscan.io/address/0x2172395BCfd4BA8118Cd4a2b5A46876E345c93Ac) covered factory and market allowances, opposing token purchases, partial and complete token-denominated secondary fills, pull-based seller proceeds, order cancellation and recovery, exact-balance solvency checks, early-cancellation rejection, permissionless cancellation after the 3,600-second grace period, current-holder refunds, and creator settlement. Immediately before cancellation it held exactly `120 kSGD`, matching `20 kSGD` of current-holder cancellation basis plus `100 kSGD` of creator liquidity. It finished Cancelled with zero kSGD balance, zero pending proceeds, and repeat claims rejected.
- Both markets report `VERSION() == 3`. The factory reports two markets in creation order and retains kSGD as its single supported token. Each market recorded two primary bets, two secondary fills, one seller cancellation, and one post-close recovery. Read-only simulations also confirmed invalid outcome, price, expiry, collateral-mode, allowance, self-fill, premature recovery/resolution/cancellation, post-close buy/fill/create/cancel, and repeat-settlement failures.
- The complete run submitted 39 successful transactions using 13,208,196 gas. Actual gas cost was `0.015022133414510759` Sepolia ETH. Gross native liquidity, purchases, and order payments were `0.000220833333333334` ETH, so conservative gross spend without netting claims was **`0.015242966747844093` Sepolia ETH**, below the explicitly authorized `0.075` ETH cap. Gross token collateral and order payments were `124.772728 kSGD`; the three initial wallet distributions moved an additional `3,000 kSGD` of economically worthless test tokens.

Configure `NEXT_PUBLIC_V3_FACTORY_ADDRESS=0xB60cEb9a8393E3E8e5876f58bEc4f2Fa3E893b64` while retaining the V1-family and V2 factory settings. The locally hosted frontend discovered all versions, displayed both V3 collateral modes, reconstructed their event history, and rendered six-decimal kSGD amounts. The live check also exposed and fixed a client-side BigInt query-key serialization error on market detail pages.

![Kronosight frontend discovering the settled V3 markets alongside all earlier versions](../screenshots/v3-sepolia-live.png)

![Settled V3 kSGD cancellation market with token-formatted history](../screenshots/v3-sepolia-token-market.png)

<details>
<summary>Complete V3 public transaction manifest (39 successful transactions)</summary>

- Deployment: [`0xb71b…0adb`](https://sepolia.etherscan.io/tx/0xb71b90103a0a5b4acd964b8ba2888e73dc02b0822b58044db9d52976df3a0adb), [`0x4718…f49b`](https://sepolia.etherscan.io/tx/0x4718bab74cea534d33180de5648a2a8f63571a9e9e65e0a1102c3681ff92f49b), [`0xf15b…873d`](https://sepolia.etherscan.io/tx/0xf15b4152f04dda30171e1c28810b0de7be13007b0bb1d4cd3b55ce257ea0873d).
- kSGD distribution and market creation: [`0xe848…b557`](https://sepolia.etherscan.io/tx/0xe84814838b54a4000b3ad8d5ca87106d6d1a5024db93305c8b31e4701d26b557), [`0x504a…22da`](https://sepolia.etherscan.io/tx/0x504a8b4dafe35c78b27414b55c76ba02d3747c60209ec8b20b34f795890822da), [`0x4024…c155`](https://sepolia.etherscan.io/tx/0x40241a9712112a254733015685bbe2af92ec3283dab946586818696db55cc155), [`0xdfc0…125f`](https://sepolia.etherscan.io/tx/0xdfc05402bf7ffbff74074f21981f2bba2562127363fe54ac4a0fa7922042125f), [`0x5e32…3b9b`](https://sepolia.etherscan.io/tx/0x5e3264aa6e86008524b20bb93717c305685874b441a2a313399f3281de9c3b9b), [`0xb613…7432`](https://sepolia.etherscan.io/tx/0xb613ef2a60c6d51bed82210704060d47d653489cc052300e255553c7e3917432).
- Native trading: [`0x8784…8314`](https://sepolia.etherscan.io/tx/0x8784473d8c336dfa167e67c1264a77c0abe88722571f14fba9cb2fa81de78314), [`0x59ea…0571`](https://sepolia.etherscan.io/tx/0x59eaec097189b9d64d124d813cd345bd3e1dfca0ae97599dbbf19e6b86fb0571), [`0x051f…b217`](https://sepolia.etherscan.io/tx/0x051f502fced958b870bfd621d61f861087f9a9c9f200f6963c2092e2b6d7b217), [`0xc639…4540`](https://sepolia.etherscan.io/tx/0xc63906146396cc59ef9328761ccbf4f225590e435a3efe025bd0bae432d54540), [`0x3251…8ee0`](https://sepolia.etherscan.io/tx/0x3251a5916aada33305eea756bfa2a00a754b906b193596c667e9b6ffd4de8ee0), [`0x2c76…8911`](https://sepolia.etherscan.io/tx/0x2c7664c1a9521ae5635951e4d17dd96dd38872ca483749d346db5fc4a66d8911), [`0xa1fe…1a49`](https://sepolia.etherscan.io/tx/0xa1fe2d25e53d3403b680cc1725c93e3993884728ba77d2e8acb5eab7cdf81a49), [`0xd44e…cabd`](https://sepolia.etherscan.io/tx/0xd44ef97d173afcec4b5890eecf02a86363da3a8d734552007ad6d41b66d9cabd), [`0x19e8…0905`](https://sepolia.etherscan.io/tx/0x19e87216006af9a63c018849a7aa25de18866536854784180354be9021ff0905).
- Token trading: [`0xaac7…fe1b`](https://sepolia.etherscan.io/tx/0xaac71310037348d71d2870213d59aba65dd8692011fe0634be29ef9abc8cfe1b), [`0x3145…699a`](https://sepolia.etherscan.io/tx/0x31459795db50601b39d3930c47d2c0e569d9bed79518324c9979c64e2811699a), [`0x58f2…ccce`](https://sepolia.etherscan.io/tx/0x58f2b7637a0bbde8284a98ceb11bd6a33cb7b6129edaaf50c39845d52ddbccce), [`0x766a…6b25`](https://sepolia.etherscan.io/tx/0x766a16e0ef152544f28981a1b65512e15e525f70e3d6ce0027c437ca78bd6b25), [`0x74b1…255e`](https://sepolia.etherscan.io/tx/0x74b18ef3be966bc2abdea26dbcc18adcd4522a82a02c30b80491cd03d75f255e), [`0x1b09…179e`](https://sepolia.etherscan.io/tx/0x1b09dcf750a8c762373353f3a3a4e15852a0a49a64510a258394cfb80d20179e), [`0xe675…ea18`](https://sepolia.etherscan.io/tx/0xe67595c2ab0d1186820d2185adf7bebfc0282ad692e770ef77a048f32cc1ea18), [`0xbd94…6d9e`](https://sepolia.etherscan.io/tx/0xbd946e6cf7830ae8e5f152944ff022ea6c17b55aea34f123627035a83e616d9e), [`0xafdc…57c6`](https://sepolia.etherscan.io/tx/0xafdc098bfa6412bb24d839465a42c59084034dc274cc9bf36578a20ac32357c6), [`0x6d0a…1933`](https://sepolia.etherscan.io/tx/0x6d0a5dd2ee81ba6c92b5138752767613a5075cec1ad24f00262eac28b9251933), [`0x9d2c…64f3`](https://sepolia.etherscan.io/tx/0x9d2c3e16531edf6c658ce3f01e44614c424cbdf71f9e904a9a6ccdbf345e64f3).
- Post-close recovery: [`0xab6f…8f05`](https://sepolia.etherscan.io/tx/0xab6f28c07b55368b7cde03e8c6774d772da3ef3e94a980a6abda2913bb2c8f05), [`0xf88c…885b`](https://sepolia.etherscan.io/tx/0xf88c194527489947e2d062ee20a9e40b68af2731e35b7139d3d41c0fd34c885b).
- Native resolution and settlement: [`0x683a…bcd9`](https://sepolia.etherscan.io/tx/0x683a289a03fc053e2b1edd563101a806c39c64eedebe4f7dd0f022a37f3fbcd9), [`0xd17e…ec67`](https://sepolia.etherscan.io/tx/0xd17e58229a2e702c79efe86504291961bac942fba35dc36e74c9dd3663b2ec67), [`0x52c0…50c0`](https://sepolia.etherscan.io/tx/0x52c06baa96977c13dfb7319f51294fb848de0297cc7812ac0c781e00225750c0), [`0x5a45…402a`](https://sepolia.etherscan.io/tx/0x5a45173d2d18954ba10c2421fd29397436d27a69086c67d0b889364e030c402a).
- Token cancellation and settlement: [`0xc332…314d`](https://sepolia.etherscan.io/tx/0xc332ebe600331e415e73769ce5db19221a80148dd6bb4efdefb96ec25cf2314d), [`0xa944…1b0d`](https://sepolia.etherscan.io/tx/0xa9442cfda0d6ebae65fc9d8aa6fcf4e9f8b5452f95e366ed18d797a8837c1b0d), [`0x8b98…967b`](https://sepolia.etherscan.io/tx/0x8b98c30220342885f37f5b7a0cdddb33402042d048472e1dbf3ac4b11585967b), [`0xb208…d5d8`](https://sepolia.etherscan.io/tx/0xb208c29ebfd56818e53c3c49809f6b472e55433c4a11e00958c514650f8dd5d8).

</details>

## V3 ERC-20 collateral

V3 uses a unified factory for native-ETH and allowlisted ERC-20 markets. Its
transferable owner manages the allowlist through a two-step ownership process;
disabling a token blocks only new markets and does not change existing market
liabilities. Token transfers must change contract and recipient balances by the
exact requested amount, so fee-on-transfer, rebasing, and otherwise non-standard
assets are unsupported. One winning share redeems for one smallest collateral
unit, and the interface formats amounts with each market's stored decimals.

The initial demonstration asset is **Kronosight Test SGD (kSGD)**, an
economically worthless six-decimal Sepolia test token with a fixed supply of
1,000,000 kSGD. It has no further minting, fees, pausing, blocklisting, rebasing,
or upgradeability and does not represent or redeem for real Singapore dollars.

Configure `NEXT_PUBLIC_V3_FACTORY_ADDRESS` to enable V3 discovery and creation
without removing any V1-family or V2 factory. Token-market creators approve the
V3 factory for initial liquidity; buyers approve the market for purchases and
order fills. Deploy only after a read-only preflight and explicit Sepolia-ETH
spending authorization:

![Kronosight V3 market creation with per-market collateral selection](../screenshots/v3-create-ui.png)

```bash
bash scripts/forge.sh script script/DeployV3.s.sol:DeployV3 --rpc-url "$SEPOLIA_RPC_URL" --broadcast
```
