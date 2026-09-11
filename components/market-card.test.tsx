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
          closes: "Aug 20, 2026",
          resolves: "Aug 21, 2026",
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
    expect(screen.getByText("Aug 21, 2026")).toBeInTheDocument();
  });
});
