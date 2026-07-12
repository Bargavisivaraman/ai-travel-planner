import { describe, expect, it } from "vitest";
import { generateWithEngine } from "@/lib/ai";
import type { GenerateInput } from "@/lib/validations";

const base: GenerateInput = {
  destination: "Lisbon",
  days: 2,
  interests: "",
  pace: "balanced",
  budgetLevel: "mid",
};

function totalCost(days: ReturnType<typeof generateWithEngine>["days"]): number {
  return days.flatMap((d) => d.activities).reduce((sum, a) => sum + a.cost, 0);
}

describe("pace knob", () => {
  it("adds more activities for a packed pace than a relaxed one", () => {
    // Use a middle day (no arrival/departure extras) for a clean comparison.
    const relaxed = generateWithEngine({ ...base, days: 3, pace: "relaxed" });
    const packed = generateWithEngine({ ...base, days: 3, pace: "packed" });

    expect(relaxed.days[1].activities).toHaveLength(3);
    expect(packed.days[1].activities).toHaveLength(5);
  });
});

describe("budget level knob", () => {
  it("scales costs: budget < mid < luxury", () => {
    const budget = totalCost(generateWithEngine({ ...base, budgetLevel: "budget" }).days);
    const mid = totalCost(generateWithEngine({ ...base, budgetLevel: "mid" }).days);
    const luxury = totalCost(generateWithEngine({ ...base, budgetLevel: "luxury" }).days);

    expect(budget).toBeLessThan(mid);
    expect(mid).toBeLessThan(luxury);
  });

  it("keeps free activities free at every budget level", () => {
    const luxury = generateWithEngine({ ...base, budgetLevel: "luxury" });
    const arrival = luxury.days[0].activities.find((a) => a.type === "HOTEL");
    expect(arrival?.cost).toBe(0);
  });
});

describe("single-day trips", () => {
  it("does not add a departure activity to a one-day trip", () => {
    const result = generateWithEngine({ ...base, days: 1 });
    expect(result.days).toHaveLength(1);
    expect(
      result.days[0].activities.some((a) => a.title.includes("Check out"))
    ).toBe(false);
  });
});
