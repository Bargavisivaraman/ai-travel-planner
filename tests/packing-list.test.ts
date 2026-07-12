import { describe, expect, it } from "vitest";
import { suggestPackingList } from "@/lib/ai";

describe("suggestPackingList", () => {
  it("always includes the essentials", () => {
    const names = suggestPackingList({ days: 5 }).map((i) => i.name);
    expect(names).toContain("Passport / ID");
    expect(names).toContain("Phone + charger");
    expect(names).toContain("Medications");
  });

  it("scales clothing with trip length, clamped to 2..10 sets", () => {
    expect(suggestPackingList({ days: 1 }).map((i) => i.name)).toContain(
      "2 sets of clothes"
    );
    expect(suggestPackingList({ days: 6 }).map((i) => i.name)).toContain(
      "6 sets of clothes"
    );
    expect(suggestPackingList({ days: 30 }).map((i) => i.name)).toContain(
      "10 sets of clothes"
    );
  });

  it("adds warm layers for winter trips", () => {
    const names = suggestPackingList({ days: 5, season: "winter" }).map((i) => i.name);
    expect(names).toContain("Warm jacket");
    expect(names).toContain("Thermal layers");
  });

  it("adds sun protection for summer trips", () => {
    const names = suggestPackingList({ days: 5, season: "hot summer" }).map(
      (i) => i.name
    );
    expect(names).toContain("Sunscreen");
    expect(names).toContain("Swimwear");
  });

  it("defaults to layerable clothing for unknown seasons", () => {
    const names = suggestPackingList({ days: 5 }).map((i) => i.name);
    expect(names).toContain("Light rain jacket");
    expect(names).toContain("Layerable clothing");
  });
});
