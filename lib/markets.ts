export type Market = {
  id: number;
  title: string;
  description: string;
  outcomes: { name: string; probability: number }[];
  volume: string;
  closes: string;
  resolves: string;
  arbitrator: string;
  status: "Open" | "Awaiting resolution" | "Resolved";
};
export const markets: Market[] = [
  {
    id: 1,
    title: "Will Ethereum exceed $10,000 before 2028?",
    description:
      "Resolves Yes if a reputable USD price index records ETH above $10,000 before 1 January 2028.",
    outcomes: [
      { name: "Yes", probability: 62 },
      { name: "No", probability: 38 },
    ],
    volume: "8.42 ETH",
    closes: "2027-12-01T00:00:00.000Z",
    resolves: "2028-01-02T00:00:00.000Z",
    arbitrator: "0x71C…92A4",
    status: "Open",
  },
  {
    id: 2,
    title: "Which city will host the 2036 Summer Games?",
    description: "Resolves using the official IOC announcement.",
    outcomes: [
      { name: "Istanbul", probability: 41 },
      { name: "Nusantara", probability: 34 },
      { name: "Other", probability: 25 },
    ],
    volume: "12.08 ETH",
    closes: "2027-06-30T00:00:00.000Z",
    resolves: "2027-07-07T00:00:00.000Z",
    arbitrator: "0x9E2…10F8",
    status: "Open",
  },
  {
    id: 3,
    title: "Will a crewed mission land on Mars before 2031?",
    description: "Resolved against publicly documented mission records.",
    outcomes: [
      { name: "Yes", probability: 18 },
      { name: "No", probability: 82 },
    ],
    volume: "5.17 ETH",
    closes: "2026-01-01T00:00:00.000Z",
    resolves: "2031-01-07T00:00:00.000Z",
    arbitrator: "0x3B0…44D1",
    status: "Awaiting resolution",
  },
];
