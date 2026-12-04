import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const toastErrorMock = vi.fn();
const toastSuccessMock = vi.fn();
const signInMock = vi.fn();
const pushMock = vi.fn();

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
}));

import RegisterPage from "@/app/register/page";

beforeEach(() => {
  toastErrorMock.mockClear();
  toastSuccessMock.mockClear();
  signInMock.mockReset();
  pushMock.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Name"), "Bargavi");
  await user.type(screen.getByLabelText("Email"), "b@example.com");
  await user.type(screen.getByLabelText("Password"), "supersecret1");
  await user.click(screen.getByRole("button", { name: "Create account" }));
}

describe("RegisterPage", () => {
  it("signs the new user in and heads to the dashboard on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, json: async () => ({ ok: true }) })),
    );
    signInMock.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<RegisterPage />);

    await fillAndSubmit(user);

    expect(signInMock).toHaveBeenCalledWith("credentials", {
      email: "b@example.com",
      password: "supersecret1",
      redirect: false,
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Account created!");
    expect(pushMock).toHaveBeenCalledWith("/dashboard");
  });

  it("shows the API's error and re-enables the form", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        json: async () => ({ error: "An account with this email already exists" }),
      })),
    );
    const user = userEvent.setup();
    render(<RegisterPage />);

    await fillAndSubmit(user);

    expect(toastErrorMock).toHaveBeenCalledWith(
      "An account with this email already exists",
    );
    expect(signInMock).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Create account" })).toBeEnabled();
  });

  it("recovers from a network drop instead of stranding the button", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const user = userEvent.setup();
    render(<RegisterPage />);

    await fillAndSubmit(user);

    expect(toastErrorMock).toHaveBeenCalledWith(
      "Could not reach the server. Please try again.",
    );
    expect(screen.getByRole("button", { name: "Create account" })).toBeEnabled();
  });
});
