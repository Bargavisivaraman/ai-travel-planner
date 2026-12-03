import { beforeEach, describe, expect, it, vi } from "vitest";

const getOwnedTripMock = vi.fn();
const updateMock = vi.fn();

vi.mock("@/lib/session", () => ({
  requireUser: vi.fn(),
  requireAdmin: vi.fn(),
  getOwnedTrip: (...a: unknown[]) => getOwnedTripMock(...a),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { trip: { update: (...a: unknown[]) => updateMock(...a) } },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

import { enableTripSharing, disableTripSharing } from "@/lib/actions";
import { normalizeShareToken, sharedTripWhere, shareUrl } from "@/lib/share";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

beforeEach(() => {
  getOwnedTripMock.mockReset();
  updateMock.mockReset();
});

describe("share token lookup guards", () => {
  it("never produces a where-clause for null, undefined or empty tokens", () => {
    for (const bad of [null, undefined, "", "   ", "\n"]) {
      expect(normalizeShareToken(bad)).toBeNull();
      expect(sharedTripWhere(bad)).toBeNull();
    }
  });

  it("rejects short or odd-charactered tokens that cannot be real links", () => {
    for (const bad of ["abc", "short-token", "a".repeat(100), "tok en with spaces!", "%27%20OR%201=1"]) {
      expect(sharedTripWhere(bad)).toBeNull();
    }
  });

  it("builds the token-or-public-slug clause for a well-formed token", () => {
    const token = "8f14e45f-ceea-467f-9b2d-1c5e6a7b8c9d";
    expect(sharedTripWhere(token)).toEqual({
      OR: [{ shareToken: token }, { shareSlug: token, isPublic: true }],
    });
  });

  it("trims surrounding whitespace before matching", () => {
    const token = "8f14e45f-ceea-467f-9b2d-1c5e6a7b8c9d";
    expect(normalizeShareToken(`  ${token}  `)).toBe(token);
  });
});

describe("shareUrl", () => {
  it("produces an absolute /share/<token> URL", () => {
    const token = "8f14e45f-ceea-467f-9b2d-1c5e6a7b8c9d";
    const url = shareUrl("https://wanderlust.app", token);
    expect(url).toBe(`https://wanderlust.app/share/${token}`);
    expect(url).toMatch(/^https:\/\/[^/]+\/share\/[A-Za-z0-9-]+$/);
  });

  it("URL-encodes anything unexpected instead of splicing it into the path", () => {
    expect(shareUrl("http://localhost:3000", "a/b?c")).toBe(
      "http://localhost:3000/share/a%2Fb%3Fc"
    );
  });
});

describe("enableTripSharing", () => {
  it("throws not found for trips the caller does not own", async () => {
    getOwnedTripMock.mockResolvedValue(null);
    await expect(enableTripSharing("t1")).rejects.toThrow("Trip not found");
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("generates, stores and returns a UUID token for the owner", async () => {
    getOwnedTripMock.mockResolvedValue({ id: "t1", userId: "u1", shareToken: null });
    updateMock.mockResolvedValue({});
    const token = await enableTripSharing("t1");
    expect(token).toMatch(UUID_RE);
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "t1" },
      data: { shareToken: token },
    });
  });

  it("keeps an existing token instead of rotating it", async () => {
    getOwnedTripMock.mockResolvedValue({
      id: "t1",
      userId: "u1",
      shareToken: "existing-token-1234567890",
    });
    await expect(enableTripSharing("t1")).resolves.toBe(
      "existing-token-1234567890"
    );
    expect(updateMock).not.toHaveBeenCalled();
  });
});

describe("disableTripSharing", () => {
  it("throws not found for trips the caller does not own", async () => {
    getOwnedTripMock.mockResolvedValue(null);
    await expect(disableTripSharing("t1")).rejects.toThrow("Trip not found");
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("nulls the token for the owner so the old link stops working", async () => {
    getOwnedTripMock.mockResolvedValue({
      id: "t1",
      userId: "u1",
      shareToken: "existing-token-1234567890",
    });
    updateMock.mockResolvedValue({});
    await disableTripSharing("t1");
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "t1" },
      data: { shareToken: null },
    });
  });
});
