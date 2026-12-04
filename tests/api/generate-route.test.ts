import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const generateItineraryMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: (...a: unknown[]) => authMock(...a),
}));
vi.mock("@/lib/ai", () => ({
  generateItinerary: (...a: unknown[]) => generateItineraryMock(...a),
}));

import { POST } from "@/app/api/generate/route";

function request(body: unknown) {
  return new Request("http://test.local/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const VALID = { destination: "Tokyo", days: 3, budget: 2000, travelers: 2 };

beforeEach(() => {
  authMock.mockReset();
  generateItineraryMock.mockReset();
});

describe("POST /api/generate", () => {
  it("rejects anonymous callers before touching the AI", async () => {
    authMock.mockResolvedValue(null);

    const res = await POST(request(VALID));

    expect(res.status).toBe(401);
    expect(generateItineraryMock).not.toHaveBeenCalled();
  });

  it("rejects input the schema refuses", async () => {
    authMock.mockResolvedValue({ user: { id: "u1" } });

    const res = await POST(request({ ...VALID, days: 0 }));

    expect(res.status).toBe(400);
    expect(generateItineraryMock).not.toHaveBeenCalled();
  });

  it("returns the generated itinerary for a valid signed-in request", async () => {
    authMock.mockResolvedValue({ user: { id: "u1" } });
    const itinerary = { source: "engine", days: [{ dayNumber: 1, city: "Tokyo" }] };
    generateItineraryMock.mockResolvedValue(itinerary);

    const res = await POST(request(VALID));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual(itinerary);
    expect(generateItineraryMock).toHaveBeenCalledWith(
      expect.objectContaining({ destination: "Tokyo", days: 3 }),
    );
  });

  it("hides generator failures behind a generic 500", async () => {
    authMock.mockResolvedValue({ user: { id: "u1" } });
    generateItineraryMock.mockRejectedValue(new Error("provider quota exceeded"));

    const res = await POST(request(VALID));

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("Failed to generate itinerary");
    expect(JSON.stringify(body)).not.toContain("quota");
  });
});
