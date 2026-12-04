import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toastSuccessMock = vi.fn();
const toastErrorMock = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccessMock(...a),
    error: (...a: unknown[]) => toastErrorMock(...a),
  },
}));

import { ActionRunner } from "@/components/action-helpers";

beforeEach(() => {
  toastSuccessMock.mockClear();
  toastErrorMock.mockClear();
});

describe("ActionRunner", () => {
  it("runs the action and confirms with a success toast", async () => {
    const action = vi.fn(async () => {});
    const user = userEvent.setup();
    render(<ActionRunner action={action}>Regenerate packing list</ActionRunner>);

    await user.click(screen.getByRole("button", { name: "Regenerate packing list" }));

    expect(action).toHaveBeenCalledOnce();
    expect(toastSuccessMock).toHaveBeenCalledWith("Done");
    expect(toastErrorMock).not.toHaveBeenCalled();
  });

  it("surfaces the thrown error's message as a toast", async () => {
    const action = vi.fn(async () => {
      throw new Error("Trip not found");
    });
    const user = userEvent.setup();
    render(<ActionRunner action={action}>Regenerate</ActionRunner>);

    await user.click(screen.getByRole("button", { name: "Regenerate" }));

    expect(toastErrorMock).toHaveBeenCalledWith("Trip not found");
    expect(toastSuccessMock).not.toHaveBeenCalled();
  });

  it("falls back to a generic message for non-Error throws", async () => {
    const action = vi.fn(async () => {
      throw "boom";
    });
    const user = userEvent.setup();
    render(<ActionRunner action={action}>Regenerate</ActionRunner>);

    await user.click(screen.getByRole("button", { name: "Regenerate" }));

    expect(toastErrorMock).toHaveBeenCalledWith("Action failed");
  });
});
