import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const setThemeMock = vi.fn();
let theme = "light";

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme, setTheme: setThemeMock }),
}));

import { ModeToggle } from "@/components/mode-toggle";

beforeEach(() => setThemeMock.mockClear());

describe("ModeToggle", () => {
  it("switches light to dark", async () => {
    theme = "light";
    const user = userEvent.setup();
    render(<ModeToggle />);

    await user.click(screen.getByLabelText("Toggle theme"));
    expect(setThemeMock).toHaveBeenCalledWith("dark");
  });

  it("switches dark back to light", async () => {
    theme = "dark";
    const user = userEvent.setup();
    render(<ModeToggle />);

    await user.click(screen.getByLabelText("Toggle theme"));
    expect(setThemeMock).toHaveBeenCalledWith("light");
  });
});
