import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const toastErrorMock = vi.fn();
vi.mock("sonner", () => ({
  toast: { error: (...a: unknown[]) => toastErrorMock(...a), success: vi.fn() },
}));

import { CheckToggle } from "@/components/action-helpers";

describe("CheckToggle", () => {
  it("reports the next checked state to the action", async () => {
    const action = vi.fn(async () => {});
    const user = userEvent.setup();
    render(<CheckToggle checked={false} action={action} label="Pack passport" />);

    await user.click(screen.getByRole("checkbox"));

    expect(action).toHaveBeenCalledWith(true);
  });

  it("unchecks an already-checked item", async () => {
    const action = vi.fn(async () => {});
    const user = userEvent.setup();
    render(<CheckToggle checked={true} action={action} label="Pack passport" />);

    await user.click(screen.getByRole("checkbox"));

    expect(action).toHaveBeenCalledWith(false);
  });

  it("strikes through a checked label but not an unchecked one", () => {
    const { rerender } = render(
      <CheckToggle checked={true} action={vi.fn()} label="Pack passport" />,
    );
    expect(screen.getByText("Pack passport")).toHaveClass("line-through");

    rerender(<CheckToggle checked={false} action={vi.fn()} label="Pack passport" />);
    expect(screen.getByText("Pack passport")).not.toHaveClass("line-through");
  });

  it("keeps the label plain when strikethrough is off", () => {
    render(
      <CheckToggle
        checked={true}
        action={vi.fn()}
        label="Visited Tokyo"
        strikethrough={false}
      />,
    );

    expect(screen.getByText("Visited Tokyo")).not.toHaveClass("line-through");
  });

  it("shows a toast when the action fails instead of crashing", async () => {
    const action = vi.fn(async () => {
      throw new Error("offline");
    });
    const user = userEvent.setup();
    render(<CheckToggle checked={false} action={action} label="Pack passport" />);

    await user.click(screen.getByRole("checkbox"));

    expect(toastErrorMock).toHaveBeenCalledWith("Could not update");
  });
});
