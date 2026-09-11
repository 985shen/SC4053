# V7 Sepolia deployment and accelerated live test

## Deployment

V7 source commit `5a5bbf727673fad40bef0cb2df9a60a859fedffd` was deployed to Sepolia on September 9, 2026 after a successful read-only preflight and explicit authorization capped at `0.15` Sepolia ETH. V7 is independent from V1.1–V6 and corrects V6's nested credential lookup by calling V5's legacy-aware `reputationOf` accessor.

- Factory: [`0xbF4aAeaAa4bc7c67365Da6E0deaF0580dba4f383`](https://sepolia.etherscan.io/address/0xbF4aAeaAa4bc7c67365Da6E0deaF0580dba4f383)
- Topic reputation registry: [`0xf7C18F4ae332b1f1cECCaf42bF376198e9FF6325`](https://sepolia.etherscan.io/address/0xf7C18F4ae332b1f1cECCaf42bF376198e9FF6325)
- Market deployer: [`0xd0122882e01EDfe05C241586ef1c0e1ea73a4e57`](https://sepolia.etherscan.io/address/0xd0122882e01EDfe05C241586ef1c0e1ea73a4e57)
- Kronosight Test SGD: [`0xb4F201dff4e9605Cb25DbCfc809d13524Ff9c77F`](https://sepolia.etherscan.io/address/0xb4F201dff4e9605Cb25DbCfc809d13524Ff9c77F)
- Deployer and initial owner: `0xE6c918316412436194b27c807DC885BFaAbcAa85`
- V5 legacy registry: `0xC0D159E4deB11175d78B5D4303F87CD2C2D38085`
- Deployment block/time: `11665831`, `2026-09-09T05:10:48Z`
- Explorer source verification: not submitted.

The authorized-commit preflight estimated 10,342,549 gas and `0.020994682574156998` ETH. Deployment succeeded with 7,907,042 gas costing `0.008557358408839240` ETH. Its mandatory gate confirmed both intended voters' complete V5 and V7 Technology reputation tuples and eligibility matched.

## Completed three-market matrix

- Undisputed native market: [`0xC7231CFE1a640E331A0cd7AdCe2f75f03acEedA8`](https://sepolia.etherscan.io/address/0xC7231CFE1a640E331A0cd7AdCe2f75f03acEedA8)
- Disputed kSGD market: [`0xFe50245E5cd25d1c24c6CdAA5eE18DFA08B0c077`](https://sepolia.etherscan.io/address/0xFe50245E5cd25d1c24c6CdAA5eE18DFA08B0c077)
- Stalled-vote cancellation market: [`0x2F552F32855Fa45408C8DA5e64f552c1323f8173`](https://sepolia.etherscan.io/address/0x2F552F32855Fa45408C8DA5e64f552c1323f8173)
- Trading close: `2026-09-09T05:42:12Z`
- Resolution/commit start: `2026-09-09T05:52:12Z`
- Reveal start: `2026-09-09T06:02:12Z`
- Tally availability: `2026-09-09T06:12:12Z`
- Stalled-market cancellation availability: `2026-09-09T06:32:12Z`

Setup created all three V7 markets, made opposing purchases, completed a partial native-market secondary sale, and pulled seller proceeds. The token voters used 10 and 20 kSGD so their `1.0` and `0.1` inherited scores cleared 30% quorum after the 20% caps. Both voters committed and revealed on the two voting markets. The native tally finalized outcome 0 after its dispute window; the token tally was disputed by a revealed voter and the named arbitrator resolved outcome 1. The third market received no votes and was permissionlessly cancelled at its liveness boundary.

All applicable voter claims, reputation finalizations, and creator remainders succeeded through pull payments. Final reads returned `Resolved`, `Resolved`, and `Cancelled`; every market held zero ETH and zero V7 kSGD, and every creator remainder was claimed. Read-only repeat simulations for both participants' claims and all three creator claims reverted.

## Frontend evidence

The locally hosted frontend was configured with only the V7 factory and a
credential-free Sepolia RPC endpoint. The market listing discovered all three
settled V7 markets and labelled their final states and collateral correctly. Its
outcome rows use the same label/bar/value template and green Yes/red No colors
as the detail pages. Listing and detail deadlines use the shared UTC
`D Mon YYYY h:mm:ss AM/PM` format.

![Kronosight market listing showing the two resolved V7 markets and the cancelled V7 market](../screenshots/v7-market-listing.png)

The creation form selected V7 for new markets and exposed its topic, collateral,
liquidity, deadline, resolution, and arbitrator fields.

![Kronosight V7 market creation form](../screenshots/v7-creation-form.png)

The three detail pages rendered the independently settled undisputed,
disputed-token, and stalled-vote cancellation paths from their live Sepolia
contracts. Dedicated responsive rows keep each forecast bar and resolution-vote
weight separated from its outcome label at desktop and mobile widths. The same
row template is used for all three result sections, with green Yes bars and red
No bars and no additional indicator dots.

### Undisputed native-ETH resolution

![Resolved V7 native-ETH market showing the undisputed vote result](../screenshots/v7-undisputed-native-market.png)

### Disputed kSGD resolution

![Resolved V7 kSGD market showing the disputed vote result](../screenshots/v7-disputed-ksgd-market.png)

### Stalled-vote cancellation

![Cancelled V7 native-ETH market showing the zero-quorum stalled vote](../screenshots/v7-stalled-cancellation-market.png)

## Spend reconciliation

Across deployment, setup, commit, reveal, tally/dispute, and settlement, 24,728,797 gas cost `0.029857656579567408` ETH. Gross native collateral, purchases, and the secondary payment totaled `0.000420833333333333` ETH. Conservative aggregate spend without netting returned collateral was `0.030278489912900741` ETH, below the authorized `0.15` ETH maximum.

## Transaction manifest

- **Deployment:** [`0xceeeb4…e5658`](https://sepolia.etherscan.io/tx/0xceeeb4950775a47a5063fc6c8d7bcca2108d5354506fc6546cb140862d1e5658), [`0xe4ba90…8f48b`](https://sepolia.etherscan.io/tx/0xe4ba9098b1b641feb9e20fa7f1c471fa0c3ca725cfd0cf528cf7c7c9cfe8f48b), [`0x5e3e77…6ebd0`](https://sepolia.etherscan.io/tx/0x5e3e77614b59667413f2711f5cf62e128c44fa6be9198efc6302f0750a46ebd0), [`0x9cff92…48ca7`](https://sepolia.etherscan.io/tx/0x9cff92df106f8e718f7af782f113fbb138b6acd2c56f86566141fd8f82548ca7), [`0x23f3f0…2756f`](https://sepolia.etherscan.io/tx/0x23f3f02268bed72a00d7b01b156b91fa67f6206062219e89796fed13b262756f), [`0xb8eb99…9fed4`](https://sepolia.etherscan.io/tx/0xb8eb99afa18cc5e95d6d390161fadbc43556b9f3b52451831518e56914f9fed4), [`0x653c4b…3a22c`](https://sepolia.etherscan.io/tx/0x653c4bf0030c6a584c35d32351455fdede242bdd804af7551eb82a0e41b3a22c), [`0xa6fcd4…b178a`](https://sepolia.etherscan.io/tx/0xa6fcd4ac6c3ac843f2afd5af22aa50af7cc07bc8ffd736a253e8ee8ddf2b178a), [`0xdc9856…30cd2`](https://sepolia.etherscan.io/tx/0xdc9856004a4c7062acaae40e19f85c80a45a2c185d60f92d7ab0f5f7b2d30cd2), [`0x4c86da…28ad5`](https://sepolia.etherscan.io/tx/0x4c86daa0250525f726446c7eb339e28ecd7637ddd688edde9268a1371a828ad5), [`0x010dfc…8f79a`](https://sepolia.etherscan.io/tx/0x010dfc1609723b5f38d0575ea9f56f92a0585e8a8ecd8dc6eff980a69408f79a)
- **Setup:** [`0x345659…41660`](https://sepolia.etherscan.io/tx/0x34565904bfbaca8b86375a3a6890daf56615889b4e75cca94a2c30bda0141660), [`0xaf1c8a…9f715`](https://sepolia.etherscan.io/tx/0xaf1c8ab86b8983b59ed7cd4bb209781e07ab39f3fa3c33ad1ea94a3e32f9f715), [`0xf70260…ae7d1`](https://sepolia.etherscan.io/tx/0xf702607fee1000ae230a8aff856dba048b9d7c73e2d6cbea8ad5b43c68bae7d1), [`0xb39354…29759`](https://sepolia.etherscan.io/tx/0xb39354aca52e2ac787d4e787dd297a7de131b48ea7419f3e62bd5a5083d29759), [`0x7084d1…e0892`](https://sepolia.etherscan.io/tx/0x7084d10c8639fc09888075907a54654a4dc1d3c85e3a2dc3fe5c8adbf72e0892), [`0xc5709e…2f9d2`](https://sepolia.etherscan.io/tx/0xc5709ec0cb916519d4fd8b5c0693ab6c118075cd40db795beb678ea62062f9d2), [`0x98aed2…ac887`](https://sepolia.etherscan.io/tx/0x98aed2d3da7da7cd9a26d3484284bffa53991a71988d0c74d0d577fe5e9ac887), [`0x4ad0eb…c5a6b`](https://sepolia.etherscan.io/tx/0x4ad0ebb94564a30bb16ee4877debb159aa82f6def2b1a380a84d8b206a6c5a6b), [`0xcd2ad3…342bf`](https://sepolia.etherscan.io/tx/0xcd2ad320d5097cfd4ed27821a7a359f53f25c309920f0108255911e73c6342bf), [`0xae422d…02dd3`](https://sepolia.etherscan.io/tx/0xae422db0557e1794c85ab0d5286c2ebaa7f5dc488fb67d1662513e43a7f02dd3), [`0xac985a…0c4f9`](https://sepolia.etherscan.io/tx/0xac985ae87f06a5a58c90926b2cde463db2b4a86292f0d98ca65f7c5001f0c4f9), [`0xcdf3b6…100b8`](https://sepolia.etherscan.io/tx/0xcdf3b64220f9859d64da1c6a5b0d015d508d157b8c46dd18cd8a0f5f5ad100b8), [`0x5dc309…1f426`](https://sepolia.etherscan.io/tx/0x5dc309def62338792fd94eda0dada65ff3df26d19df38311559e907f35d1f426), [`0x43abd7…e70d1`](https://sepolia.etherscan.io/tx/0x43abd73132dad71b5e7513aafa2008b272cf3cecd6900cc4d53efcaedf7e70d1), [`0x7aa2a6…b15a8`](https://sepolia.etherscan.io/tx/0x7aa2a67ec865d598569b4e832bd10a35bb714c29dddc79fbf01614dcd9db15a8), [`0x52f296…99f51`](https://sepolia.etherscan.io/tx/0x52f2967a314c5789de57cd6786cdf012ef8625be3b736dc3b384e7e091399f51), [`0x49768e…6bd56`](https://sepolia.etherscan.io/tx/0x49768e06780677a6b73e0f033d79d591978c2835f1473dfa237ba2ede366bd56), [`0x962bb7…db90b`](https://sepolia.etherscan.io/tx/0x962bb782ccecfaab9f1faf87fc8056c652a570f66c5cc0356b69f9a5ffbdb90b)
- **Commit:** [`0xf98ac4…57063`](https://sepolia.etherscan.io/tx/0xf98ac4467b803477d56308d5c92019ec2fc2d5c19d3140629fda85c481257063), [`0x01bce1…ec2b8`](https://sepolia.etherscan.io/tx/0x01bce1e204fe34f4fa185eb622b5db82111e1268d2ec9d3c5ebd288b61fec2b8), [`0x148bc5…d42cb`](https://sepolia.etherscan.io/tx/0x148bc51633b995c8708b4b415b7dd46f9b7c4ef8515f6643adb37034034d42cb), [`0xf30d6d…f06f7`](https://sepolia.etherscan.io/tx/0xf30d6d6737cf9c34669206f2a53c5c6a6cc4ca020317d1e40c8e9e5d5b3f06f7)
- **Reveal:** [`0xbf7cff…76a4c`](https://sepolia.etherscan.io/tx/0xbf7cff854d8f7ee296561a7d17d20365434b2c41b2a09bd4c503dbafdb476a4c), [`0x85c0b3…f89be`](https://sepolia.etherscan.io/tx/0x85c0b343366609ebab2cde2a8fb7ac5286c5f907a5e70e3d7433805129df89be), [`0x06ed0b…23f03`](https://sepolia.etherscan.io/tx/0x06ed0b810383ee4bbdba390152f02db27cd982ecd3e2399e1d90480240223f03), [`0x4a847b…8d817`](https://sepolia.etherscan.io/tx/0x4a847b84e3c3301600e6baca9867b95aff446192bb5cc868c1c62a70c318d817)
- **Tally/dispute:** [`0x65fb9b…e2762`](https://sepolia.etherscan.io/tx/0x65fb9bc6fa4c5683bbda787ea11a14bb40ca2c1a4a74806c025141dc08ee2762), [`0x83c954…bea4e`](https://sepolia.etherscan.io/tx/0x83c954f516c932c6ff034af8a73020e92fdbb11be5485167d4a1b6470f1bea4e), [`0x59dd64…662f7`](https://sepolia.etherscan.io/tx/0x59dd6493d72bcb6e7d08a23b49c99327f6d74a95e29672d72eed3976097662f7), [`0xc1411c…275d0`](https://sepolia.etherscan.io/tx/0xc1411c0e5146297b63b4d8c07d71b1c868a4b48ac77df8082981dc2f198275d0)
- **Settlement:** [`0x3b845e…6a34e`](https://sepolia.etherscan.io/tx/0x3b845e0b28564377208fcf45118a69733ac3be49e335b53225960c696806a34e), [`0x7b3c9d…72180`](https://sepolia.etherscan.io/tx/0x7b3c9de43d1e5e4050f3e5b87fee5de12bd0dd6c8655a1cab5c317cf6ca72180), [`0xec8262…58b1f`](https://sepolia.etherscan.io/tx/0xec8262b4abe713e89eeeb1b6b8478f05c551e16ecf644c23647622c505758b1f), [`0x59a381…172ee`](https://sepolia.etherscan.io/tx/0x59a3810bc7da0475545df6df7290eade01ea6f4411cd2c58da333d2539c172ee), [`0xde6af0…6e7a7`](https://sepolia.etherscan.io/tx/0xde6af006e52eb93c09a38f17e545e527f45981aaf066305a5199a97a6b86e7a7), [`0xb9e283…1d52a`](https://sepolia.etherscan.io/tx/0xb9e28386890f4278004c11e818f401f3b57ec58e31939750c9cc7d8df3c1d52a), [`0x5af1da…92219`](https://sepolia.etherscan.io/tx/0x5af1da292debe70bac6826dc149e10828917a6627d78b9d00d2983fbacc92219), [`0x317a69…40d08`](https://sepolia.etherscan.io/tx/0x317a6998ac6cb1f8310098a48370d6141605ac422b0697995d5025e8e3340d08), [`0x163e40…7a13e`](https://sepolia.etherscan.io/tx/0x163e40c127ece61413ec43d8ea51ce2daf82b3416b30ec2694ae41ea63b7a13e), [`0x963dc5…7f43d`](https://sepolia.etherscan.io/tx/0x963dc54668d20840ed1a529a44e931b8aa8e57be1b7dd53b500e09ecd357f43d), [`0xe715b0…7824d`](https://sepolia.etherscan.io/tx/0xe715b01920f33641d28f06b50ab6b68add65632893a71bbfffcda40b02a7824d), [`0xe328c0…4793b`](https://sepolia.etherscan.io/tx/0xe328c06c9bad6803349a178ae651f33e6cd10c4554e845af3fa1ea3b0444793b), [`0xed2d84…cdaba`](https://sepolia.etherscan.io/tx/0xed2d84b4cc959dc444d58eeb6510738632e112b8b6da3821eb5c80f6846cdaba), [`0x6211b6…5ed3b`](https://sepolia.etherscan.io/tx/0x6211b6c1f0dfba2b66a004bec337627c8a37fa87b8cc238ff3820152d425ed3b)
