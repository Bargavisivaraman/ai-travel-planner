import { beforeEach, describe, expect, it, vi } from "vitest";

const getOwnedTripMock = vi.fn();
const findManyMock = vi.fn();

vi.mock("@/lib/session", () => ({
  getOwnedTrip: (...a: unknown[]) => getOwnedTripMock(...a),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { expense: { findMany: (...a: unknown[]) => findManyMock(...a) } },
}));

import { GET } from "@/app/api/trips/[id]/export/expenses/route";

function call(id: string) {
  return GET(new Request("http://test.local"), { params: Promise.resolve({ id }) });
}

beforeEach(() => {
  getOwnedTripMock.mockReset();
  findManyMock.mockReset();
});

describe("GET /api/trips/[id]/export/expenses", () => {
  it("404s for a trip the caller does not own, without touching expenses", async () => {
    getOwnedTripMock.mockResolvedValue(null);

    const res = await call("t1");

    expect(res.status).toBe(404);
    expect(findManyMock).not.toHaveBeenCalled();
  });

  it("streams the trip's expenses as a hardened CSV attachment", async () => {
    getOwnedTripMock.mockResolvedValue({ id: "t1", currency: "EUR" });
    findManyMock.mockResolvedValue([
      {
        date: new Date("2026-07-01T10:00:00.000Z"),
        category: "Food",
        description: "Dinner, with wine",
        amount: 45.5,
      },
      {
        date: new Date("2026-07-02T10:00:00.000Z"),
        category: "Other",
        description: '=HYPERLINK("http://evil")',
        amount: 5,
      },
    ]);

    const res = await call("t1");

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Content-Disposition")).toBe(
      'attachment; filename="expenses-t1.csv"',
    );
    expect(await res.text()).toBe(
      '"Date","Category","Description","Amount","Currency"\r\n' +
        '"2026-07-01","Food","Dinner, with wine","45.50","EUR"\r\n' +
        '"2026-07-02","Other","\'=HYPERLINK(""http://evil"")","5.00","EUR"\r\n',
    );
    expect(findManyMock).toHaveBeenCalledWith({
      where: { tripId: "t1" },
      orderBy: { date: "asc" },
    });
  });

  it("returns just the header row for a trip with no expenses", async () => {
    getOwnedTripMock.mockResolvedValue({ id: "t1", currency: "USD" });
    findManyMock.mockResolvedValue([]);

    const res = await call("t1");

    expect(await res.text()).toBe(
      '"Date","Category","Description","Amount","Currency"\r\n',
    );
  });
});
