import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({
  auth: (...a: unknown[]) => authMock(...a),
  signOut: vi.fn(),
}));
vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

import { Navbar } from "@/components/navbar";

beforeEach(() => authMock.mockReset());

describe("Navbar (server component)", () => {
  it("shows sign-in for visitors and no member links", async () => {
    authMock.mockResolvedValue(null);
    render(await Navbar());

    expect(screen.getByText("Wanderlust")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("Admin")).not.toBeInTheDocument();
  });

  it("shows member links and the initials avatar when signed in", async () => {
    authMock.mockResolvedValue({
      user: { id: "u1", name: "Bargavi Sivaraman", email: "b@example.com", role: "USER" },
    });
    render(await Navbar());

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Favorites")).toBeInTheDocument();
    expect(screen.getByText("BS")).toBeInTheDocument();
    expect(screen.queryByText("Admin")).not.toBeInTheDocument();
  });

  it("reveals the admin link only for admins", async () => {
    authMock.mockResolvedValue({
      user: { id: "a1", name: "Admin", email: "a@example.com", role: "ADMIN" },
    });
    render(await Navbar());

    expect(screen.getByText("Admin")).toBeInTheDocument();
  });
});
