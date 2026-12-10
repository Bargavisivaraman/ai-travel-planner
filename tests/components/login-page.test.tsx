import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toastErrorMock = vi.fn();
const toastSuccessMock = vi.fn();
const signInMock = vi.fn();
const pushMock = vi.fn();
let callbackParam: string | null = null;

vi.mock("sonner", () => ({
  toast: {
    error: (...a: unknown[]) => toastErrorMock(...a),
    success: (...a: unknown[]) => toastSuccessMock(...a),
  },
}));
vi.mock("next-auth/react", () => ({
  signIn: (...a: unknown[]) => signInMock(...a),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(
    callbackParam === null ? "" : `callbackUrl=${encodeURIComponent(callbackParam)}`,
  ),
}));

import LoginPage from "@/app/login/page";

beforeEach(() => {
  toastErrorMock.mockClear();
  toastSuccessMock.mockClear();
  signInMock.mockReset();
  pushMock.mockClear();
  callbackParam = null;
});

describe("LoginPage", () => {
  it("signs in with the pre-filled demo credentials and lands on the dashboard", async () => {
    signInMock.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(signInMock).toHaveBeenCalledWith("credentials", {
      email: "demo@wanderlust.app",
      password: "demo1234",
      redirect: false,
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Welcome back!");
    expect(pushMock).toHaveBeenCalledWith("/dashboard");
  });

  it("shows an error and re-enables the form on bad credentials", async () => {
    signInMock.mockResolvedValue({ error: "CredentialsSignin" });
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(toastErrorMock).toHaveBeenCalledWith("Invalid email or password");
    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  it("follows a safe callbackUrl after sign-in", async () => {
    callbackParam = "/trips/t1";
    signInMock.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(pushMock).toHaveBeenCalledWith("/trips/t1");
  });

  it("refuses an open-redirect callbackUrl and falls back to the dashboard", async () => {
    callbackParam = "https://evil.example/phish";
    signInMock.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(pushMock).toHaveBeenCalledWith("/dashboard");
  });
});
