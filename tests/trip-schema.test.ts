import { describe, expect, it } from "vitest";
import { tripSchema } from "@/lib/validations";

const minimal = { title: "Japan 2026" };

describe("tripSchema", () => {
  it("fills defaults for a minimal trip", () => {
    const result = tripSchema.parse(minimal);
    expect(result.budget).toBe(0);
    expect(result.currency).toBe("USD");
    expect(result.travelers).toBe(1);
    expect(result.status).toBe("PLANNING");
    expect(result.isPublic).toBe(false);
  });

  it("coerces numeric strings for budget and travelers", () => {
    const result = tripSchema.parse({ ...minimal, budget: "2500", travelers: "3" });
    expect(result.budget).toBe(2500);
    expect(result.travelers).toBe(3);
  });

  it("rejects a negative budget and non-integer travelers", () => {
    expect(tripSchema.safeParse({ ...minimal, budget: -1 }).success).toBe(false);
    expect(tripSchema.safeParse({ ...minimal, travelers: 1.5 }).success).toBe(false);
  });

  it("caps travelers at 50", () => {
    expect(tripSchema.safeParse({ ...minimal, travelers: 51 }).success).toBe(false);
  });

  it("accepts a valid cover image URL or an empty string, but not junk", () => {
    expect(
      tripSchema.safeParse({ ...minimal, coverImage: "https://x.com/a.jpg" }).success
    ).toBe(true);
    expect(tripSchema.safeParse({ ...minimal, coverImage: "" }).success).toBe(true);
    expect(tripSchema.safeParse({ ...minimal, coverImage: "not a url" }).success).toBe(
      false
    );
  });

  it("only allows known statuses", () => {
    expect(tripSchema.safeParse({ ...minimal, status: "BOOKED" }).success).toBe(true);
    expect(tripSchema.safeParse({ ...minimal, status: "DREAMING" }).success).toBe(false);
  });
});
