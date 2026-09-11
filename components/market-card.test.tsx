import "@testing-library/jest-dom/vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarketCard } from "./market-card";

describe("MarketCard", () => {
  it("shows the market status, outcomes, probabilities, and dates", () => {
    render(
      <MarketCard
        market={{
          id: 42,
          title: "Will the demonstration succeed?",
          description: "A test market",
          outcomes: [
            { name: "Yes", probability: 65 },
            { name: "No", probability: 35 },
          ],
          volume: "1.25 ETH",
          closes: "2026-08-20T00:00:00.000Z",
          resolves: "2026-08-21T00:00:00.000Z",
          arbitrator: "0x123…456",
          status: "Open",
        }}
      />,
    );

    const resultRows = document.querySelectorAll(
      ".card .chartRow.resultRow.cardResultRow",
    );
    expect(resultRows).toHaveLength(2);
    expect(document.querySelector(".card .dot")).not.toBeInTheDocument();
    expect(resultRows[0]?.querySelector(".bar i")).not.toHaveClass("noOutcome");
    expect(resultRows[1]?.querySelector(".bar i")).toHaveClass("noOutcome");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/markets/42");
    expect(
      screen.getByText("Will the demonstration succeed?"),
    ).toBeInTheDocument();
    expect(screen.getByText("65%")).toBeInTheDocument();
    expect(screen.getByText("35%")).toBeInTheDocument();
    expect(screen.getByText("20 Aug 2026 12:00:00 AM")).toBeInTheDocument();
    expect(screen.getByText("21 Aug 2026 12:00:00 AM")).toBeInTheDocument();
  });
});
