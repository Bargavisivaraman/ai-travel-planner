import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const redirectMock = vi.fn((to: string) => {
  throw new Error(`REDIRECT:${to}`);
});
const findUniqueMock = vi.fn();

vi.mock("@/auth", () => ({ auth: (...a: unknown[]) => authMock(...a) }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => redirectMock(to) }));
vi.mock("@/lib/prisma", () => ({
  prisma: { trip: { findUnique: (...a: unknown[]) => findUniqueMock(...a) } },
}));

import { getOwnedTrip, requireAdmin, requireUser } from "@/lib/session";

beforeEach(() => {
  authMock.mockReset();
  redirectMock.mockClear();
  findUniqueMock.mockReset();
});

describe("requireUser", () => {
  it("redirects signed-out visitors to login", async () => {
    authMock.mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });

  it("returns the signed-in user", async () => {
    authMock.mockResolvedValue({ user: { id: "u1", role: "USER" } });
    await expect(requireUser()).resolves.toEqual({ id: "u1", role: "USER" });
  });
});

describe("requireAdmin", () => {
  it("bounces non-admins to the dashboard", async () => {
    authMock.mockResolvedValue({ user: { id: "u1", role: "USER" } });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/dashboard");
  });

  it("returns admins", async () => {
    authMock.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    await expect(requireAdmin()).resolves.toMatchObject({ role: "ADMIN" });
  });
});

describe("getOwnedTrip", () => {
  it("returns null for other people's trips", async () => {
    authMock.mockResolvedValue({ user: { id: "u1", role: "USER" } });
    findUniqueMock.mockResolvedValue({ id: "t1", userId: "someone-else" });
    await expect(getOwnedTrip("t1")).resolves.toBeNull();
  });

  it("returns the trip for its owner", async () => {
    authMock.mockResolvedValue({ user: { id: "u1", role: "USER" } });
    findUniqueMock.mockResolvedValue({ id: "t1", userId: "u1" });
    await expect(getOwnedTrip("t1")).resolves.toMatchObject({ id: "t1" });
  });

  it("lets admins load any trip, but signed-out callers nothing", async () => {
    authMock.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    findUniqueMock.mockResolvedValue({ id: "t1", userId: "someone-else" });
    await expect(getOwnedTrip("t1")).resolves.toMatchObject({ id: "t1" });

    authMock.mockResolvedValue(null);
    await expect(getOwnedTrip("t1")).resolves.toBeNull();
  });
});
