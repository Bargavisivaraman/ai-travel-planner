import { afterEach, describe, expect, it, vi } from "vitest";
import { generateItinerary, generateWithEngine } from "@/lib/ai";
import type { GenerateInput } from "@/lib/validations";

const input: GenerateInput = {
  destination: "Lisbon",
  days: 3,
  interests: "",
  pace: "balanced",
  budgetLevel: "mid",
};

afterEach(() => vi.unstubAllEnvs());

describe("generateWithEngine structure", () => {
  it("produces one entry per day, numbered from 1", () => {
    const result = generateWithEngine(input);
    expect(result.days).toHaveLength(3);
    expect(result.days.map((d) => d.dayNumber)).toEqual([1, 2, 3]);
    expect(result.destination).toBe("Lisbon");
    expect(result.source).toBe("engine");
  });

  it("starts with arrival and ends with departure", () => {
    const result = generateWithEngine(input);
    const first = result.days[0];
    const last = result.days[result.days.length - 1];

    expect(first.activities.some((a) => a.type === "HOTEL" && a.title.includes("check-in"))).toBe(true);
    expect(last.activities.some((a) => a.type === "TRANSPORT" && a.title.includes("Check out"))).toBe(true);
  });

  it("sorts each day's activities by time", () => {
    const result = generateWithEngine({ ...input, days: 4 });
    for (const day of result.days) {
      const times = day.activities.map((a) => a.time);
      expect(times).toEqual([...times].sort());
    }
  });

  it("trims whitespace from the destination", () => {
    const result = generateWithEngine({ ...input, destination: "  Lisbon  " });
    expect(result.destination).toBe("Lisbon");
  });

  it("writes arrival, departure, and mid-trip summaries", () => {
    const result = generateWithEngine(input);
    expect(result.days[0].summary).toContain("Arrival");
    expect(result.days[1].summary).toContain("Full day");
    expect(result.days[2].summary).toContain("departure");
  });
});

describe("generateItinerary fallback", () => {
  it("uses the local engine when no OpenAI key is set", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    const result = await generateItinerary(input);
    expect(result.source).toBe("engine");
    expect(result.days).toHaveLength(3);
  });
});
