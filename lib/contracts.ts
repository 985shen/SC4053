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

export const factoryConfigurationError = Boolean(
  configuredFactoryAddress && !factoryAddresses.length,
);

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
