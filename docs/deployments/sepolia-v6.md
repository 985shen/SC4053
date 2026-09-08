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

The voting, dispute, cancellation, pull-settlement, final zero-balance checks, and browser smoke test remain in progress. V6 must remain disabled by default until they pass.
