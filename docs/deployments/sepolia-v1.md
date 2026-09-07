# Sepolia V1 deployment reports

[Back to the deployment index](README.md) · [Back to the project README](../../README.md)

## Sepolia V1.1 deployment — seven-day grace period

The immutable V1.1 contracts from source commit `6f817ad4ab1bfe45a4301e1fd2077b23cec2314a` use a seven-day cancellation grace period and were deployed and exercised on Sepolia on September 3, 2026. This is an unaudited testnet demonstration, not a production deployment.

- Factory: [`0x3864F1Cc752a428167C86840B1E139F2e51998Bf`](https://sepolia.etherscan.io/address/0x3864F1Cc752a428167C86840B1E139F2e51998Bf)
- Deployment transaction: [`0xb3d643738e7191ac027f71417c8d8f3916c6148c0241b577290bb4effdc586e6`](https://sepolia.etherscan.io/tx/0xb3d643738e7191ac027f71417c8d8f3916c6148c0241b577290bb4effdc586e6)
- Resolved happy-path market: [`0x6315051406ED1980031bFa08e2502bB217164994`](https://sepolia.etherscan.io/address/0x6315051406ED1980031bFa08e2502bB217164994)
- Pending cancellation-path market: [`0x2d2117CacB8223fF3a0780D320Ef6E4687B26dE7`](https://sepolia.etherscan.io/address/0x2d2117CacB8223fF3a0780D320Ef6E4687B26dE7)

![Locally hosted Kronosight frontend in its safe demo-catalog mode](../sepolia-deployment.png)

The factory deployment receipt succeeded in block `11626065`. Its address contains 8,648 bytes of runtime code, and ABI-compatible `marketCount()` and `allMarkets()` calls returned the two expected markets after creation. Explorer source-code verification has not been submitted.

The happy path covered independent creation and arbitration, two opposing purchases with quote/slippage protection, rejection of early and unauthorized resolution, rejection of trading at the close boundary, arbitrator resolution, winner and creator pull claims, and rejection of repeated claims. The factory reports both markets through `marketCount()` and `allMarkets()`, and the resolved market records two `SharesBought` events, 0.0007 ETH total collateral, 0.0002 ETH volume, and two bets.

Public happy-path transactions:

- [Create market](https://sepolia.etherscan.io/tx/0xc7947add458c43a0c7b5f28d2549b1693b640ab8b43e83a56c21297ecfbbd5f6)
- [Buy Yes](https://sepolia.etherscan.io/tx/0x3916b74bc0e4b5c2f6fded7a03719e18e87d020835cdd0566a8a314cb43f69f0) and [buy No](https://sepolia.etherscan.io/tx/0x54224f01d04c4b1c0c4b236fb0541c0218bdedc237a99bcb2d143206d828070e)
- [Resolve Yes](https://sepolia.etherscan.io/tx/0xd0db1f1cfe4d4bfe3a07a0eb865ed48264a1a85c5686328b199a0cd713944f18)
- [Winner claim](https://sepolia.etherscan.io/tx/0x189b6e711b20a1bbf380612140fd0d5552fd9e1b8c697d886a026565737ec537) and [creator remainder claim](https://sepolia.etherscan.io/tx/0x72cdbae2c5463142e51cf6e713b78d2466e2f622023dcf83e6866e9c32a37537)

The [cancellation-path market creation](https://sepolia.etherscan.io/tx/0x78c778976438cbaf334cacc8074b49da9749400fb2c5ec29e41b48c526820ca2) was deliberately left unresolved after [Yes](https://sepolia.etherscan.io/tx/0x7dd8fdeb6c69296cb7a5aad4f7f7cbb7f75c5b9bb1d76b2f00d76e48fc73f7e2) and [No](https://sepolia.etherscan.io/tx/0xe176bdb87d53b106bb8c86477cf50300f75c44f45d7d97c5284d5091d3336a29) purchases. Early cancellation was rejected, and its immutable seven-day grace period ends at **September 10, 2026 10:49:24 UTC**. Cancellation, participant refunds, creator remainder withdrawal, and repeat-claim rejection remain pending until that timestamp; the grace period was not shortened for testing.

### Sepolia V1.2 deployment — one-hour grace period

V1.2 source commit `90529479ffffa75f694f301e253ab0a720323a3d` reduces the cancellation grace period for newly deployed markets from seven days to one hour so the complete public cancellation workflow can be tested in a single session. This required a new factory deployment: V1.1 and its markets are immutable and retain their seven-day grace period. The pending V1.1 market remains an active liability and must still be cancelled and settled through its original contract after its existing deadline, even though the accelerated V1.2 market completes the V1-family cancellation milestone.

- Factory: [`0xaCBbddeB46D9D973Ea0Ac15fd55BE862023CB144`](https://sepolia.etherscan.io/address/0xaCBbddeB46D9D973Ea0Ac15fd55BE862023CB144)
- Deployment transaction: [`0x9e7e26d3d451e0e02a209664d41b10142f33e34a2cd430a6ef7a48ab2f4573b6`](https://sepolia.etherscan.io/tx/0x9e7e26d3d451e0e02a209664d41b10142f33e34a2cd430a6ef7a48ab2f4573b6)
- Accelerated cancellation-path market: [`0x47e0393D0BcF7ef30C002f830C55a54eef992f87`](https://sepolia.etherscan.io/address/0x47e0393D0BcF7ef30C002f830C55a54eef992f87)

The replacement factory was deployed in block `11630976` on September 4, 2026 at 03:49:24 UTC. Its address contains 8,646 bytes of runtime code, and `marketCount()` and `allMarkets()` return the accelerated market. The market reports a 3,600-second grace period. Trading closed at September 4, 2026 03:57:24 UTC, resolution began at 03:59:24 UTC, and cancellation became eligible at 04:59:24 UTC. Read-only simulations confirmed that an early cancellation reverted with `TooEarly` and a post-close purchase reverted with `TradingClosed`.

The creator supplied 0.0001 ETH of liquidity, and two participants made opposing 0.00005 ETH purchases. The resulting market recorded 0.0002 ETH total collateral, 0.0001 ETH volume, and two bets. It was deliberately left unresolved. Participant one permissionlessly [cancelled it](https://sepolia.etherscan.io/tx/0xdf32b6d0ffc46b3d0e9eba31feab1affa077150dc969bcdf30f1d97a67a51249) at September 4, 2026 04:59:48 UTC, after which [participant one](https://sepolia.etherscan.io/tx/0xe6a1c7fa3b5db6f87c1d406df6b82709fe734e1e31bb0c25067c1f290798ffc5) and [participant two](https://sepolia.etherscan.io/tx/0x290ade67089ee4790a9f941482882c39f2e8b2a41ab50d652c1d28fa58bfebfe) each pulled their exact 0.00005 ETH refund, and the [creator pulled the 0.0001 ETH remainder](https://sepolia.etherscan.io/tx/0x530660665823e65dbe13502123c894f7e51791dd660fcd5bc8fbffde4c4a78c5). The final status is `Cancelled`, both participant contributions are zero, `creatorClaimed` is true, and the contract balance is zero. Read-only repeat participant and creator claim simulations reverted with `NothingToClaim`.

Public setup transactions:

- [Create accelerated market](https://sepolia.etherscan.io/tx/0x47c913b28c9fdbf4dc605b12fd0c524c1cdc560c9e648fe8b320d0beafdfc7cd)
- [Buy Yes](https://sepolia.etherscan.io/tx/0x9994a9d43215d7e29a21f3c2d098cc6dfe4c87e59fd1b2de38545df143845e85) and [buy No](https://sepolia.etherscan.io/tx/0xfbbddfc4c6cfd61d7a40e5e16a4125c3afa0a75233204079390f9d39c1978f12)

The run used 0.004100115744351425 Sepolia ETH in gas and sent 0.0002 Sepolia ETH in gross collateral, for a conservative gross spend of **0.004300115744351425 Sepolia ETH**, below the authorized 0.02 Sepolia ETH cap. Refunds were not netted against this total. Explorer source-code verification has not been submitted.

The deployment and initial lifecycle charged approximately 0.007519 Sepolia ETH in gas plus sent collateral, below the authorized 0.025 ETH cap. A complete public-testnet lifecycle still requires externally supplied deployment credentials, test ETH, and independent creator/arbitrator/participant wallets. Local tests do not substitute for the public-network smoke test.
