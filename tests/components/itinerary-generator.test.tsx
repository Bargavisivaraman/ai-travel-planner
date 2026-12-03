import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const toastError = vi.fn();
const toastSuccess = vi.fn();
const saveMock = vi.fn();

vi.mock("sonner", () => ({
  toast: {
    error: (...a: unknown[]) => toastError(...a),
    success: (...a: unknown[]) => toastSuccess(...a),
  },
}));
vi.mock("@/lib/actions", () => ({
  saveGeneratedItinerary: (...a: unknown[]) => saveMock(...a),
}));

import { ItineraryGenerator } from "@/components/itinerary-generator";

const RESULT = {
  source: "engine",
  days: [{ dayNumber: 1, city: "Tokyo", summary: "Arrive", activities: [] }],
};

beforeEach(() => {
  toastError.mockClear();
  toastSuccess.mockClear();
  saveMock.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

function renderGen(destination = "Tokyo") {
  render(
    <ItineraryGenerator tripId="t1" defaultDestination={destination} hasExistingDays={true} />,
  );
}

describe("ItineraryGenerator", () => {
  it("refuses to generate without a destination", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderGen("");

    await user.click(screen.getByText("Generate itinerary"));

    expect(toastError).toHaveBeenCalledWith("Enter a destination");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("generates and offers to save the result", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      json: async () => RESULT,
    })));
    const user = userEvent.setup();
    renderGen();

    await user.click(screen.getByText("Generate itinerary"));

    expect(toastSuccess).toHaveBeenCalledWith("Itinerary generated");
    await user.click(await screen.findByText(/Replace existing days/));
    expect(saveMock).toHaveBeenCalledWith("t1", RESULT, true);
  });

  it("surfaces the API's error message", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: false,
      json: async () => ({ error: "Rate limited" }),
    })));
    const user = userEvent.setup();
    renderGen();

    await user.click(screen.getByText("Generate itinerary"));

    expect(toastError).toHaveBeenCalledWith("Rate limited");
    expect(screen.queryByText(/Replace existing days/)).not.toBeInTheDocument();
  });
});
