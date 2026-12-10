import { beforeEach, describe, expect, it, vi } from "vitest";

const getOwnedTripMock = vi.fn();
const findManyMock = vi.fn();

vi.mock("@/lib/session", () => ({
  getOwnedTrip: (...a: unknown[]) => getOwnedTripMock(...a),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { itineraryDay: { findMany: (...a: unknown[]) => findManyMock(...a) } },
}));

import { GET } from "@/app/api/trips/[id]/export/calendar/route";

function call(id: string) {
  return GET(new Request("http://test.local"), { params: Promise.resolve({ id }) });
}

const TRIP = {
  id: "t1",
  title: "Tokyo in spring",
  startDate: new Date("2026-04-01T00:00:00.000Z"),
  updatedAt: new Date("2026-03-20T12:00:00.000Z"),
};

beforeEach(() => {
  getOwnedTripMock.mockReset();
  findManyMock.mockReset();
});

describe("GET /api/trips/[id]/export/calendar", () => {
  it("404s for a trip the caller does not own, without touching the itinerary", async () => {
    getOwnedTripMock.mockResolvedValue(null);

    const res = await call("t1");

    expect(res.status).toBe(404);
    expect(findManyMock).not.toHaveBeenCalled();
  });

  it("streams the itinerary as an .ics attachment", async () => {
    getOwnedTripMock.mockResolvedValue(TRIP);
    findManyMock.mockResolvedValue([
      {
        dayNumber: 1,
        date: null,
        city: "Tokyo",
        summary: null,
        activities: [{ time: "09:00", title: "Senso-ji", location: "Asakusa" }],
      },
    ]);

    const res = await call("t1");

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/calendar");
    expect(res.headers.get("Content-Disposition")).toBe(
      'attachment; filename="itinerary-t1.ics"',
    );
    const body = await res.text();
    expect(body).toContain("BEGIN:VCALENDAR");
    expect(body).toContain("UID:t1-day-1@wanderlust");
    // Day 1 falls back to the trip start date.
    expect(body).toContain("DTSTART;VALUE=DATE:20260401");
    expect(findManyMock).toHaveBeenCalledWith({
      where: { tripId: "t1" },
      orderBy: { dayNumber: "asc" },
      include: { activities: { orderBy: { order: "asc" } } },
    });
  });
});
