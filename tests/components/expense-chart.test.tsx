import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ExpenseChart } from "@/components/expense-chart";

const DATA = [
  { name: "Food", value: 300 },
  { name: "Hotels", value: 700 },
];

describe("ExpenseChart", () => {
  it("shows budget usage with formatted amounts", () => {
    render(<ExpenseChart data={DATA} budget={2000} spent={1000} currency="USD" />);

    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText(/\$1,000 of \$2,000/)).toBeInTheDocument();
  });

  it("caps the meter at 100% and flags overspend", () => {
    const { container } = render(
      <ExpenseChart data={DATA} budget={1000} spent={1500} currency="USD" />,
    );

    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(container.querySelector(".bg-destructive")).not.toBeNull();
  });

  it("treats a zero budget as 0% instead of dividing by zero", () => {
    render(<ExpenseChart data={[]} budget={0} spent={250} currency="USD" />);

    expect(screen.getByText("0%")).toBeInTheDocument();
  });
});
