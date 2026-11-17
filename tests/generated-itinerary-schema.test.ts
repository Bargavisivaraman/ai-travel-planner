import { describe, expect, it } from "vitest";
import { generatedDaySchema, generatedDaysSchema } from "@/lib/validations";

const goodActivity = {
  time: "09:00",
  title: "Visit the castle",
  description: "A guided morning tour.",
  location: "Old Town",
  type: "SIGHTSEEING",
  cost: 20,
};

const goodDay = {
  dayNumber: 1,
  city: "Prague",
  summary: "Arrival day.",
  activities: [goodActivity],
};

describe("generatedDaySchema", () => {
  it("accepts a well-formed day unchanged", () => {
    const day = generatedDaySchema.parse(goodDay);
    expect(day.activities).toHaveLength(1);
    expect(day.activities[0].type).toBe("SIGHTSEEING");
    expect(day.activities[0].cost).toBe(20);
  });

  it("normalizes an unknown activity type to OTHER", () => {
    const day = generatedDaySchema.parse({
      ...goodDay,
      activities: [{ ...goodActivity, type: "MUSEUM" }],
    });
    expect(day.activities[0].type).toBe("OTHER");
  });

  it("coerces a string cost and falls back to 0 for garbage", () => {
    const day = generatedDaySchema.parse({
      ...goodDay,
      activities: [
        { ...goodActivity, cost: "15" },
        { ...goodActivity, cost: "free" },
        { ...goodActivity, cost: -5 },
      ],
    });
    expect(day.activities.map((a) => a.cost)).toEqual([15, 0, 0]);
  });

  it("drops activities without a title instead of crashing", () => {
    const day = generatedDaySchema.parse({
      ...goodDay,
      activities: [goodActivity, { time: "12:00" }, { ...goodActivity, title: "  " }],
    });
    expect(day.activities).toHaveLength(1);
  });

  it("recovers from a missing activities array", () => {
    const day = generatedDaySchema.parse({ dayNumber: 2, city: "Prague", summary: "" });
    expect(day.activities).toEqual([]);
  });
});

describe("generatedDaysSchema", () => {
  it("rejects a payload that is not a day list", () => {
    expect(generatedDaysSchema.safeParse(undefined).success).toBe(false);
    expect(generatedDaysSchema.safeParse("not days").success).toBe(false);
    expect(generatedDaysSchema.safeParse([]).success).toBe(false);
  });

  it("caps the itinerary at 31 days", () => {
    const days = Array.from({ length: 32 }, (_, i) => ({ ...goodDay, dayNumber: i + 1 }));
    expect(generatedDaysSchema.safeParse(days).success).toBe(false);
    expect(generatedDaysSchema.safeParse(days.slice(0, 31)).success).toBe(true);
  });
});
