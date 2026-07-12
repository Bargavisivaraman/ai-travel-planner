import { describe, expect, it } from "vitest";
import { generateSchema } from "@/lib/validations";

const minimal = { destination: "Lisbon", days: 5 };

describe("generateSchema", () => {
  it("fills defaults for pace, budget level, and interests", () => {
    const result = generateSchema.parse(minimal);
    expect(result.pace).toBe("balanced");
    expect(result.budgetLevel).toBe("mid");
    expect(result.interests).toBe("");
  });

  it("coerces the day count from a string", () => {
    expect(generateSchema.parse({ ...minimal, days: "7" }).days).toBe(7);
  });

  it("bounds the trip length to 1..21 days", () => {
    expect(generateSchema.safeParse({ ...minimal, days: 0 }).success).toBe(false);
    expect(generateSchema.safeParse({ ...minimal, days: 22 }).success).toBe(false);
    expect(generateSchema.safeParse({ ...minimal, days: 21 }).success).toBe(true);
  });

  it("requires a real destination", () => {
    expect(generateSchema.safeParse({ destination: "L", days: 5 }).success).toBe(false);
  });

  it("only allows known pace and budget values", () => {
    expect(
      generateSchema.safeParse({ ...minimal, pace: "sprint" }).success
    ).toBe(false);
    expect(
      generateSchema.safeParse({ ...minimal, budgetLevel: "free" }).success
    ).toBe(false);
  });
});
