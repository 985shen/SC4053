import { isAddress, type Address } from "viem";

export function parseFactoryAddress(value: string | undefined) {
  const configuredAddress = value?.trim();
  return configuredAddress && isAddress(configuredAddress)
    ? configuredAddress
    : undefined;
}

export function parseFactoryAddresses(value: string | undefined): Address[] {
  if (!value?.trim()) return [];

  const addresses = value.split(",").map((entry) => entry.trim());
  if (addresses.some((address) => !isAddress(address))) return [];

  return [
    ...new Set(addresses.map((address) => address.toLowerCase())),
  ] as Address[];
}

const configuredFactoryAddress =
  process.env.NEXT_PUBLIC_FACTORY_ADDRESS?.trim();

export const factoryAddresses = parseFactoryAddresses(configuredFactoryAddress);
export const factoryAddress: Address | undefined = factoryAddresses[0];

const configuredV2FactoryAddress =
  process.env.NEXT_PUBLIC_V2_FACTORY_ADDRESS?.trim();
export const v2FactoryAddresses = parseFactoryAddresses(
  configuredV2FactoryAddress,
);
export const v2FactoryAddress: Address | undefined = v2FactoryAddresses[0];
const configuredV3FactoryAddress =
  process.env.NEXT_PUBLIC_V3_FACTORY_ADDRESS?.trim();
export const v3FactoryAddresses = parseFactoryAddresses(
  configuredV3FactoryAddress,
);
export const v3FactoryAddress: Address | undefined = v3FactoryAddresses[0];
const configuredV4FactoryAddress =
  process.env.NEXT_PUBLIC_V4_FACTORY_ADDRESS?.trim();
export const v4FactoryAddresses = parseFactoryAddresses(
  configuredV4FactoryAddress,
);
export const v4FactoryAddress: Address | undefined = v4FactoryAddresses[0];
const configuredV5FactoryAddress =
  process.env.NEXT_PUBLIC_V5_FACTORY_ADDRESS?.trim();
export const v5FactoryAddresses = parseFactoryAddresses(
  configuredV5FactoryAddress,
);
export const v5FactoryAddress: Address | undefined = v5FactoryAddresses[0];
const configuredV6FactoryAddress =
  process.env.NEXT_PUBLIC_V6_FACTORY_ADDRESS?.trim();
export const v6FactoryAddresses = parseFactoryAddresses(
  configuredV6FactoryAddress,
);
export const v6FactoryAddress: Address | undefined = v6FactoryAddresses[0];
const configuredV7FactoryAddress =
  process.env.NEXT_PUBLIC_V7_FACTORY_ADDRESS?.trim();
export const v7FactoryAddresses = parseFactoryAddresses(
  configuredV7FactoryAddress,
);
export const v7FactoryAddress: Address | undefined = v7FactoryAddresses[0];

export const factoryConfigurationError = Boolean(
  (configuredFactoryAddress && !factoryAddresses.length) ||
    (configuredV2FactoryAddress && !v2FactoryAddresses.length) ||
    (configuredV3FactoryAddress && !v3FactoryAddresses.length) ||
    (configuredV4FactoryAddress && !v4FactoryAddresses.length) ||
    (configuredV5FactoryAddress && !v5FactoryAddresses.length) ||
    (configuredV6FactoryAddress && !v6FactoryAddresses.length) ||
    (configuredV7FactoryAddress && !v7FactoryAddresses.length),
);

export type ContractVersion = "v1" | "v2" | "v3" | "v4" | "v5" | "v6" | "v7";

export const configuredFactories = [
  ...v7FactoryAddresses.map((address) => ({ address, version: "v7" as const })),
  ...v6FactoryAddresses.map((address) => ({ address, version: "v6" as const })),
  ...v5FactoryAddresses.map((address) => ({ address, version: "v5" as const })),
  ...v4FactoryAddresses.map((address) => ({ address, version: "v4" as const })),
  ...v3FactoryAddresses.map((address) => ({ address, version: "v3" as const })),
  ...v2FactoryAddresses.map((address) => ({ address, version: "v2" as const })),
  ...factoryAddresses.map((address) => ({ address, version: "v1" as const })),
];

export const factoryAbi = [
  {
    type: "function",
    name: "allMarkets",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address[]" }],
  },
  {
    type: "function",
    name: "createMarket",
    stateMutability: "payable",
    inputs: [
      { name: "question", type: "string" },
      { name: "description", type: "string" },
      { name: "outcomes", type: "string[]" },
      { name: "closeTime", type: "uint64" },
      { name: "resolutionTime", type: "uint64" },
      { name: "arbitrator", type: "address" },
    ],
    outputs: [{ name: "market", type: "address" }],
  },
] as const;

export const v3FactoryAbi = [
  factoryAbi[0],
  {
    type: "function",
    name: "allKnownTokens",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address[]" }],
  },
  {
    type: "function",
    name: "tokenConfigs",
    stateMutability: "view",
    inputs: [{ name: "token", type: "address" }],
    outputs: [
      { name: "supported", type: "bool" },
      { name: "decimals", type: "uint8" },
    ],
  },
  {
    type: "function",
    name: "createNativeMarket",
    stateMutability: "payable",
    inputs: factoryAbi[1].inputs,
    outputs: [{ name: "market", type: "address" }],
  },
  {
    type: "function",
    name: "createTokenMarket",
    stateMutability: "nonpayable",
    inputs: [
      ...factoryAbi[1].inputs,
      { name: "token", type: "address" },
      { name: "initialLiquidity", type: "uint256" },
    ],
    outputs: [{ name: "market", type: "address" }],
  },
] as const;

export const v4FactoryAbi = [
  v3FactoryAbi[0],
  v3FactoryAbi[1],
  v3FactoryAbi[2],
  {
    ...v3FactoryAbi[3],
    inputs: [...factoryAbi[1].inputs, { name: "topicId", type: "bytes32" }],
  },
  {
    ...v3FactoryAbi[4],
    inputs: [
      ...factoryAbi[1].inputs,
      { name: "topicId", type: "bytes32" },
      { name: "token", type: "address" },
      { name: "initialLiquidity", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "reputationRegistry",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
] as const;

export const v5FactoryAbi = v4FactoryAbi;
export const v6FactoryAbi = [
  v3FactoryAbi[0],
  v3FactoryAbi[1],
  v3FactoryAbi[2],
  {
    ...v3FactoryAbi[3],
    inputs: [...factoryAbi[1].inputs, { name: "topicId", type: "bytes32" }],
  },
  {
    ...v3FactoryAbi[4],
    inputs: [
      ...factoryAbi[1].inputs,
      { name: "topicId", type: "bytes32" },
      { name: "token", type: "address" },
      { name: "initialLiquidity", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "reputationRegistry",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
] as const;

export const v7FactoryAbi = [...v6FactoryAbi] as const;

export const marketAbi = [
  {
    type: "event",
    name: "SharesBought",
    inputs: [
      { name: "buyer", type: "address", indexed: true },
      { name: "outcome", type: "uint256", indexed: true },
      { name: "collateral", type: "uint256", indexed: false },
      { name: "shares", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "Resolved",
    inputs: [{ name: "outcome", type: "uint256", indexed: true }],
  },
  {
    type: "event",
    name: "Cancelled",
    inputs: [],
  },
  {
    type: "event",
    name: "Claimed",
    inputs: [
      { name: "user", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
  },
  {
    type: "function",
    name: "question",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
  {
    type: "function",
    name: "description",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
  {
    type: "function",
    name: "outcomes",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string[]" }],
  },
  {
    type: "function",
    name: "closeTime",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "resolutionTime",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "arbitrator",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "creator",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "status",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint8" }],
  },
  {
    type: "function",
    name: "winningOutcome",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "creatorClaimed",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "GRACE_PERIOD",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "totalCollateral",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "totalVolume",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "totalBets",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "shares",
    stateMutability: "view",
    inputs: [
      { name: "account", type: "address" },
      { name: "outcome", type: "uint256" },
    ],
    outputs: [{ name: "amount", type: "uint256" }],
  },
  {
    type: "function",
    name: "contributions",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "amount", type: "uint256" }],
  },
  {
    type: "function",
    name: "quote",
    stateMutability: "view",
    inputs: [
      { name: "outcome", type: "uint256" },
      { name: "investment", type: "uint256" },
    ],
    outputs: [{ name: "bought", type: "uint256" }],
  },
  {
    type: "function",
    name: "probabilities",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256[]" }],
  },
  {
    type: "function",
    name: "buy",
    stateMutability: "payable",
    inputs: [
      { name: "outcome", type: "uint256" },
      { name: "minShares", type: "uint256" },
    ],
    outputs: [{ name: "bought", type: "uint256" }],
  },
  {
    type: "function",
    name: "resolve",
    stateMutability: "nonpayable",
    inputs: [{ name: "outcome", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "cancel",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "claim",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "claimCreatorRemainder",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
] as const;

export const v2MarketAbi = [
  ...marketAbi,
  {
    type: "event",
    name: "SellOrderCreated",
    inputs: [
      { name: "orderId", type: "uint256", indexed: true },
      { name: "seller", type: "address", indexed: true },
      { name: "outcome", type: "uint256", indexed: true },
      { name: "shares", type: "uint256", indexed: false },
      { name: "priceWad", type: "uint256", indexed: false },
      { name: "expiry", type: "uint64", indexed: false },
    ],
  },
  {
    type: "event",
    name: "SellOrderFilled",
    inputs: [
      { name: "orderId", type: "uint256", indexed: true },
      { name: "seller", type: "address", indexed: true },
      { name: "buyer", type: "address", indexed: true },
      { name: "outcome", type: "uint256", indexed: false },
      { name: "shares", type: "uint256", indexed: false },
      { name: "payment", type: "uint256", indexed: false },
      { name: "basisTransferred", type: "uint256", indexed: false },
      { name: "sharesRemaining", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "SellOrderCancelled",
    inputs: [
      { name: "orderId", type: "uint256", indexed: true },
      { name: "seller", type: "address", indexed: true },
      { name: "sharesReturned", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "SellOrderRecovered",
    inputs: [
      { name: "orderId", type: "uint256", indexed: true },
      { name: "seller", type: "address", indexed: true },
      { name: "sharesReturned", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "ProceedsClaimed",
    inputs: [
      { name: "seller", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
  },
  {
    type: "function",
    name: "VERSION",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "totalSecondaryTrades",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "totalSecondaryVolume",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "totalOrderCancellations",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "totalOrderRecoveries",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "nextOrderId",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "escrowedShares",
    stateMutability: "view",
    inputs: [
      { name: "account", type: "address" },
      { name: "outcome", type: "uint256" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "cancellationBasis",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "claimableProceeds",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "sellOrders",
    stateMutability: "view",
    inputs: [{ name: "orderId", type: "uint256" }],
    outputs: [
      { name: "seller", type: "address" },
      { name: "expiry", type: "uint64" },
      { name: "outcome", type: "uint256" },
      { name: "sharesRemaining", type: "uint256" },
      { name: "priceWad", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "quoteOrderFill",
    stateMutability: "view",
    inputs: [
      { name: "orderId", type: "uint256" },
      { name: "sharesToBuy", type: "uint256" },
    ],
    outputs: [{ name: "payment", type: "uint256" }],
  },
  {
    type: "function",
    name: "createSellOrder",
    stateMutability: "nonpayable",
    inputs: [
      { name: "outcome", type: "uint256" },
      { name: "sharesToSell", type: "uint256" },
      { name: "priceWad", type: "uint256" },
      { name: "expiry", type: "uint64" },
    ],
    outputs: [{ name: "orderId", type: "uint256" }],
  },
  {
    type: "function",
    name: "fillSellOrder",
    stateMutability: "payable",
    inputs: [
      { name: "orderId", type: "uint256" },
      { name: "sharesToBuy", type: "uint256" },
      { name: "maxPayment", type: "uint256" },
      { name: "deadline", type: "uint64" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "cancelSellOrder",
    stateMutability: "nonpayable",
    inputs: [{ name: "orderId", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "recoverSellOrder",
    stateMutability: "nonpayable",
    inputs: [{ name: "orderId", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "claimProceeds",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
] as const;

export const v3MarketAbi = [
  ...v2MarketAbi,
  {
    type: "function",
    name: "collateralToken",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "collateralDecimals",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint8" }],
  },
  {
    type: "function",
    name: "buyToken",
    stateMutability: "payable",
    inputs: [
      { name: "outcome", type: "uint256" },
      { name: "investment", type: "uint256" },
      { name: "minShares", type: "uint256" },
    ],
    outputs: [{ name: "bought", type: "uint256" }],
  },
  {
    type: "function",
    name: "fillSellOrderToken",
    stateMutability: "payable",
    inputs: [
      { name: "orderId", type: "uint256" },
      { name: "sharesToBuy", type: "uint256" },
      { name: "maxPayment", type: "uint256" },
      { name: "deadline", type: "uint64" },
    ],
    outputs: [],
  },
] as const;

export const v4MarketAbi = [
  ...v3MarketAbi,
  {
    type: "event",
    name: "InfluenceChanged",
    inputs: [
      { name: "account", type: "address", indexed: true },
      { name: "outcome", type: "uint256", indexed: true },
      { name: "oldBasis", type: "uint256", indexed: false },
      { name: "newBasis", type: "uint256", indexed: false },
      { name: "oldContribution", type: "uint256", indexed: false },
      { name: "newContribution", type: "uint256", indexed: false },
      { name: "snapshotScore", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "ReputationFinalized",
    inputs: [
      { name: "account", type: "address", indexed: true },
      { name: "observationScore", type: "uint256", indexed: false },
      { name: "evidence", type: "uint256", indexed: false },
    ],
  },
  {
    type: "function",
    name: "topicId",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "bytes32" }],
  },
  {
    type: "function",
    name: "reputationRegistry",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "reputationWeightedProbabilities",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256[]" }],
  },
  {
    type: "function",
    name: "signalBasis",
    stateMutability: "view",
    inputs: [
      { name: "account", type: "address" },
      { name: "outcome", type: "uint256" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "weightedContribution",
    stateMutability: "view",
    inputs: [
      { name: "account", type: "address" },
      { name: "outcome", type: "uint256" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "reputationFinalized",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "finalizeReputation",
    stateMutability: "nonpayable",
    inputs: [{ name: "account", type: "address" }],
    outputs: [],
  },
] as const;

export const v5MarketAbi = [
  ...v4MarketAbi,
  {
    type: "event",
    name: "VoteCommitted",
    inputs: [
      { name: "voter", type: "address", indexed: true },
      { name: "commitment", type: "bytes32", indexed: true },
    ],
  },
  {
    type: "event",
    name: "VoteRevealed",
    inputs: [
      { name: "voter", type: "address", indexed: true },
      { name: "outcome", type: "uint256", indexed: true },
      { name: "weight", type: "uint256", indexed: false },
    ],
  },
  {
    type: "function",
    name: "COMMIT_PERIOD",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "REVEAL_PERIOD",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "DISPUTE_PERIOD",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "voteTalliedAt",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "voteDisputed",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "proposedOutcome",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "totalRevealedVoteWeight",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "outcomeVoteWeights",
    stateMutability: "view",
    inputs: [{ name: "outcome", type: "uint256" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "voteCommitments",
    stateMutability: "view",
    inputs: [{ name: "voter", type: "address" }],
    outputs: [{ type: "bytes32" }],
  },
  {
    type: "function",
    name: "voteRevealed",
    stateMutability: "view",
    inputs: [{ name: "voter", type: "address" }],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "commitVote",
    stateMutability: "nonpayable",
    inputs: [{ name: "commitment", type: "bytes32" }],
    outputs: [],
  },
  {
    type: "function",
    name: "revealVote",
    stateMutability: "nonpayable",
    inputs: [
      { name: "outcome", type: "uint256" },
      { name: "salt", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "tallyVotes",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "disputeVoteResult",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "finalizeVoteResult",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "resolveDispute",
    stateMutability: "nonpayable",
    inputs: [{ name: "outcome", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "cancellationEligibleAt",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;

export const v6MarketAbi = [
  ...v4MarketAbi,
  {
    type: "event",
    name: "VoteCommitted",
    inputs: [
      { name: "voter", type: "address", indexed: true },
      { name: "commitment", type: "bytes32", indexed: true },
    ],
  },
  {
    type: "event",
    name: "VoteRevealed",
    inputs: [
      { name: "voter", type: "address", indexed: true },
      { name: "outcome", type: "uint256", indexed: true },
      { name: "weight", type: "uint256", indexed: false },
    ],
  },
  {
    type: "function",
    name: "COMMIT_PERIOD",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "REVEAL_PERIOD",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "DISPUTE_PERIOD",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "voteTalliedAt",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint64" }],
  },
  {
    type: "function",
    name: "voteDisputed",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "proposedOutcome",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "totalRevealedVoteWeight",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "outcomeVoteWeights",
    stateMutability: "view",
    inputs: [{ name: "outcome", type: "uint256" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "voteCommitments",
    stateMutability: "view",
    inputs: [{ name: "voter", type: "address" }],
    outputs: [{ type: "bytes32" }],
  },
  {
    type: "function",
    name: "voteRevealed",
    stateMutability: "view",
    inputs: [{ name: "voter", type: "address" }],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "commitVote",
    stateMutability: "nonpayable",
    inputs: [{ name: "commitment", type: "bytes32" }],
    outputs: [],
  },
  {
    type: "function",
    name: "revealVote",
    stateMutability: "nonpayable",
    inputs: [
      { name: "outcome", type: "uint256" },
      { name: "salt", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "tallyVotes",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "disputeVoteResult",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "finalizeVoteResult",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "resolveDispute",
    stateMutability: "nonpayable",
    inputs: [{ name: "outcome", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "cancellationEligibleAt",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;

export const v7MarketAbi = [...v6MarketAbi] as const;

export const reputationRegistryAbi = [
  {
    type: "event",
    name: "ReputationUpdated",
    inputs: [
      { name: "account", type: "address", indexed: true },
      { name: "topicId", type: "bytes32", indexed: true },
      { name: "market", type: "address", indexed: true },
      { name: "oldScore", type: "uint256", indexed: false },
      { name: "newScore", type: "uint256", indexed: false },
      { name: "creditedEvidence", type: "uint256", indexed: false },
      { name: "totalEvidence", type: "uint256", indexed: false },
      { name: "resolvedForecasts", type: "uint256", indexed: false },
    ],
  },
  {
    type: "function",
    name: "topics",
    stateMutability: "view",
    inputs: [{ name: "topicId", type: "bytes32" }],
    outputs: [
      { name: "enabled", type: "bool" },
      { name: "label", type: "string" },
    ],
  },
  {
    type: "function",
    name: "effectiveScore",
    stateMutability: "view",
    inputs: [
      { name: "account", type: "address" },
      { name: "topicId", type: "bytes32" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "reputations",
    stateMutability: "view",
    inputs: [
      { name: "account", type: "address" },
      { name: "topicId", type: "bytes32" },
    ],
    outputs: [
      { name: "score", type: "uint128" },
      { name: "evidence", type: "uint128" },
      { name: "resolvedForecasts", type: "uint64" },
      { name: "lastUpdatedAt", type: "uint64" },
    ],
  },
] as const;

export const reputationRegistryV5Abi = [
  ...reputationRegistryAbi,
  {
    type: "function",
    name: "reputationOf",
    stateMutability: "view",
    inputs: [
      { name: "account", type: "address" },
      { name: "topicId", type: "bytes32" },
    ],
    outputs: [
      { name: "score", type: "uint256" },
      { name: "evidence", type: "uint256" },
      { name: "resolvedForecasts", type: "uint256" },
      { name: "lastUpdatedAt", type: "uint256" },
    ],
  },
] as const;

export const erc20Abi = [
  {
    type: "function",
    name: "symbol",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
] as const;
