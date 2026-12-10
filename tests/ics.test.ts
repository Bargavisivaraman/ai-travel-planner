import { describe, expect, it } from "vitest";
import { buildTripCalendar, foldLine, icsEscape, resolveDayDate } from "@/lib/ics";

const TRIP = {
  id: "t1",
  title: "Tokyo in spring",
  startDate: new Date("2026-04-01T00:00:00.000Z"),
  updatedAt: new Date("2026-03-20T12:00:00.000Z"),
};

function day(overrides: Partial<Parameters<typeof resolveDayDate>[1]> = {}) {
  return {
    dayNumber: 1,
    date: null,
    city: "Tokyo",
    summary: null,
    activities: [],
    ...overrides,
  };
}

describe("icsEscape", () => {
  it("escapes the RFC 5545 special characters", () => {
    expect(icsEscape("a;b,c\\d")).toBe("a\\;b\\,c\\\\d");
    expect(icsEscape("line1\nline2")).toBe("line1\\nline2");
    expect(icsEscape("crlf\r\nline")).toBe("crlf\\nline");
  });
});

describe("foldLine", () => {
  it("folds long lines with CRLF plus a space continuation", () => {
    const folded = foldLine("X".repeat(100));
    expect(folded).toBe("X".repeat(74) + "\r\n " + "X".repeat(26));
  });

  it("leaves short lines alone", () => {
    expect(foldLine("short")).toBe("short");
  });
});

describe("resolveDayDate", () => {
  it("prefers the day's own date", () => {
    const own = new Date("2026-04-10T00:00:00.000Z");
    expect(resolveDayDate(TRIP, day({ date: own }))).toBe(own);
  });

  it("counts forward from the trip start when the day has none", () => {
    const resolved = resolveDayDate(TRIP, day({ dayNumber: 3 }));
    expect(resolved?.toISOString().slice(0, 10)).toBe("2026-04-03");
  });

  it("returns null when neither the day nor the trip is dated", () => {
    expect(resolveDayDate({ ...TRIP, startDate: null }, day())).toBeNull();
  });
});

describe("buildTripCalendar", () => {
  it("emits one all-day event per dated day, in day order", () => {
    const ics = buildTripCalendar(TRIP, [
      day({ dayNumber: 2, city: "Kyoto" }),
      day({
        dayNumber: 1,
        activities: [
          { time: "09:00", title: "Senso-ji", location: "Asakusa" },
          { time: null, title: "Ramen, extra noodles", location: null },
        ],
      }),
    ]);

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    // Day 1 sorts before day 2 regardless of input order.
    expect(ics.indexOf("UID:t1-day-1@wanderlust")).toBeLessThan(
      ics.indexOf("UID:t1-day-2@wanderlust"),
    );
    expect(ics).toContain("DTSTART;VALUE=DATE:20260401");
    // All-day events end the next day (DTEND is exclusive).
    expect(ics).toContain("DTEND;VALUE=DATE:20260402");
    // The activity comma is escaped so it survives calendar import.
    expect(ics).toContain("09:00 Senso-ji @ Asakusa\\nRamen\\, extra noodles");
  });

  it("skips days that cannot be placed on a calendar", () => {
    const ics = buildTripCalendar({ ...TRIP, startDate: null }, [
      day({ dayNumber: 1 }),
      day({ dayNumber: 2, date: new Date("2026-05-01T00:00:00.000Z") }),
    ]);

    expect(ics).not.toContain("UID:t1-day-1@wanderlust");
    expect(ics).toContain("UID:t1-day-2@wanderlust");
  });

  it("produces no events but a valid calendar for an undatable trip", () => {
    const ics = buildTripCalendar({ ...TRIP, startDate: null }, [day()]);

    expect(ics).not.toContain("BEGIN:VEVENT");
    expect(ics).toContain("BEGIN:VCALENDAR");
  });
});
