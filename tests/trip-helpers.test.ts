import { describe, expect, it } from "vitest";
import { defaultChecklist, weatherTips } from "@/lib/ai";

describe("defaultChecklist", () => {
  it("returns the ten standard pre-trip tasks", () => {
    const list = defaultChecklist();
    expect(list).toHaveLength(10);
    expect(list).toContain("Book flights");
    expect(list).toContain("Get travel insurance");
    // No duplicates
    expect(new Set(list).size).toBe(list.length);
  });
});

describe("weatherTips", () => {
  it("personalizes the forecast tip to the destination", () => {
    const tips = weatherTips("Reykjavik");
    expect(tips[0]).toContain("Reykjavik");
    expect(tips.length).toBeGreaterThanOrEqual(5);
  });
});
