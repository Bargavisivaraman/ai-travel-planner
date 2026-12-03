import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const enableMock = vi.fn();
const disableMock = vi.fn();

vi.mock("@/lib/actions", () => ({
  enableTripSharing: (...a: unknown[]) => enableMock(...a),
  disableTripSharing: (...a: unknown[]) => disableMock(...a),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { ShareToggle } from "@/components/share-toggle";

beforeEach(() => {
  enableMock.mockReset();
  disableMock.mockReset();
});

describe("ShareToggle", () => {
  it("enables sharing and shows the live link", async () => {
    enableMock.mockResolvedValue("tok123abc");
    const user = userEvent.setup();
    render(<ShareToggle tripId="t1" shareToken={null} />);

    await user.click(screen.getByText("Share"));
    expect(screen.getByText(/Link sharing off/)).toBeInTheDocument();

    await user.click(screen.getByText(/Link sharing off/));

    expect(enableMock).toHaveBeenCalledWith("t1");
    expect(await screen.findByText(/Link sharing on/)).toBeInTheDocument();
    expect(screen.getByDisplayValue(/\/share\/tok123abc/)).toBeInTheDocument();
  });

  it("revokes an existing link", async () => {
    disableMock.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<ShareToggle tripId="t1" shareToken="oldtok" />);

    await user.click(screen.getByText("Share"));
    await user.click(screen.getByText(/Link sharing on/));

    expect(disableMock).toHaveBeenCalledWith("t1");
    expect(await screen.findByText(/Link sharing off/)).toBeInTheDocument();
  });

  it("keeps the old state when the action fails", async () => {
    enableMock.mockRejectedValue(new Error("nope"));
    const user = userEvent.setup();
    render(<ShareToggle tripId="t1" shareToken={null} />);

    await user.click(screen.getByText("Share"));
    await user.click(screen.getByText(/Link sharing off/));

    expect(await screen.findByText(/Link sharing off/)).toBeInTheDocument();
  });
});
