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

export const factoryConfigurationError = Boolean(
  (configuredFactoryAddress && !factoryAddresses.length) ||
    (configuredV2FactoryAddress && !v2FactoryAddresses.length),
);

export type ContractVersion = "v1" | "v2";

export const configuredFactories = [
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
