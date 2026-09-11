import "@testing-library/jest-dom/vitest";
import { Suspense } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Detail from "./page";

vi.mock("@/components/wallet-button", () => ({
  WalletButton: () => <button>Wallet</button>,
}));

vi.mock("@/components/onchain-market-detail", () => ({
  OnchainMarketDetail: ({ address }: { address: string }) => (
    <p>On-chain market {address}</p>
  ),
}));

async function renderDetail(id: string) {
  const params = Promise.resolve({ id });
  await act(async () => {
    render(
      <Suspense fallback={<p>Loading route…</p>}>
        <Detail params={params} />
      </Suspense>,
    );
    await params;
  });
}

describe("Market detail routing", () => {
  afterEach(cleanup);

  it("shows a dedicated not-found state for an unknown demo ID", async () => {
    await renderDetail("999999");

    expect(
      await screen.findByRole("heading", {
        name: "No market matches this URL.",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Ethereum exceed/)).toBeNull();
  });

  it("routes an Ethereum address to the on-chain detail", async () => {
    const address = "0x0000000000000000000000000000000000000001";
    await renderDetail(address);

    expect(
      await screen.findByText(`On-chain market ${address}`),
    ).toBeInTheDocument();
  });

  it("formats demo-market dates with midnight times", async () => {
    await renderDetail("1");

    expect(
      await screen.findByText("1 Dec 2027 12:00:00 AM"),
    ).toBeInTheDocument();
    expect(screen.getByText("2 Jan 2028 12:00:00 AM")).toBeInTheDocument();
  });
});
