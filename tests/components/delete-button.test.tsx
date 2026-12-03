import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const toastErrorMock = vi.fn();
vi.mock("sonner", () => ({
  toast: { error: (...a: unknown[]) => toastErrorMock(...a), success: vi.fn() },
}));

import { DeleteButton } from "@/components/action-helpers";

afterEach(() => {
  toastErrorMock.mockClear();
  vi.unstubAllGlobals();
});

describe("DeleteButton", () => {
  it("runs the action on click", async () => {
    const action = vi.fn(async () => {});
    const user = userEvent.setup();
    render(<DeleteButton action={action} label="Remove city" />);

    await user.click(screen.getByText("Remove city"));
    expect(action).toHaveBeenCalledOnce();
  });

  it("asks for confirmation first and aborts on cancel", async () => {
    const action = vi.fn(async () => {});
    vi.stubGlobal("confirm", vi.fn(() => false));
    const user = userEvent.setup();
    render(<DeleteButton action={action} confirm="Delete this trip?" label="Delete" />);

    await user.click(screen.getByText("Delete"));

    expect(window.confirm).toHaveBeenCalledWith("Delete this trip?");
    expect(action).not.toHaveBeenCalled();
  });

  it("surfaces action failures as a toast instead of crashing", async () => {
    const action = vi.fn(async () => {
      throw new Error("Trip not found");
    });
    const user = userEvent.setup();
    render(<DeleteButton action={action} label="Delete" />);

    await user.click(screen.getByText("Delete"));

    expect(toastErrorMock).toHaveBeenCalledWith("Trip not found");
  });
})
