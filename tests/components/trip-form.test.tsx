import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TripForm } from "@/components/trip-form";

describe("TripForm (new trip)", () => {
  it("starts with the documented defaults", () => {
    render(<TripForm action={vi.fn()} />);

    expect(screen.getByLabelText("Budget")).toHaveValue(1000);
    expect(screen.getByLabelText("Travelers")).toHaveValue(1);
    expect(screen.getByLabelText("Currency")).toHaveValue("USD");
    expect(screen.getByLabelText("Status")).toHaveValue("PLANNING");
    expect(screen.getByLabelText(/public & shareable/)).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Save trip" })).toBeEnabled();
  });

  it("submits the defaults as form data and locks the button", async () => {
    const received: Record<string, FormDataEntryValue | null> = {};
    const action = vi.fn((fd: FormData) => {
      received.budget = fd.get("budget");
      received.currency = fd.get("currency");
      received.travelers = fd.get("travelers");
      received.status = fd.get("status");
      received.title = fd.get("title");
    });
    const user = userEvent.setup();
    render(<TripForm action={action} />);

    await user.type(screen.getByLabelText("Trip title *"), "Summer in Italy");
    await user.click(screen.getByRole("button", { name: "Save trip" }));

    expect(action).toHaveBeenCalledOnce();
    expect(received).toEqual({
      budget: "1000",
      currency: "USD",
      travelers: "1",
      status: "PLANNING",
      title: "Summer in Italy",
    });
    // While a server action is in flight the button must not allow a second
    // submission of the same trip.
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
  });

  it("uses a custom submit label when given one", () => {
    render(<TripForm action={vi.fn()} submitLabel="Update trip" />);

    expect(screen.getByRole("button", { name: "Update trip" })).toBeInTheDocument();
  });
});

describe("TripForm (editing an existing trip)", () => {
  const TRIP = {
    title: "Tokyo in spring",
    description: "Cherry blossoms",
    coverImage: "https://images.example/tokyo.jpg",
    startDate: new Date("2026-04-01T00:00:00.000Z"),
    endDate: "2026-04-09",
    budget: 3500,
    currency: "JPY",
    travelers: 2,
    status: "BOOKED",
    isPublic: true,
  };

  it("prefills every field from the trip", () => {
    render(<TripForm action={vi.fn()} trip={TRIP} />);

    expect(screen.getByLabelText("Trip title *")).toHaveValue("Tokyo in spring");
    expect(screen.getByLabelText("Description")).toHaveValue("Cherry blossoms");
    expect(screen.getByLabelText("Cover image URL")).toHaveValue(
      "https://images.example/tokyo.jpg",
    );
    expect(screen.getByLabelText("Budget")).toHaveValue(3500);
    expect(screen.getByLabelText("Currency")).toHaveValue("JPY");
    expect(screen.getByLabelText("Travelers")).toHaveValue(2);
    expect(screen.getByLabelText("Status")).toHaveValue("BOOKED");
    expect(screen.getByLabelText(/public & shareable/)).toBeChecked();
  });

  it("normalizes Date objects and ISO strings into date-input values", () => {
    render(<TripForm action={vi.fn()} trip={TRIP} />);

    // A Date arrives from Prisma, a string from serialized props; both must
    // land in the yyyy-mm-dd shape the native date input requires.
    expect(screen.getByLabelText("Start date")).toHaveValue("2026-04-01");
    expect(screen.getByLabelText("End date")).toHaveValue("2026-04-09");
  });

  it("leaves the date inputs empty for missing or unparseable dates", () => {
    render(
      <TripForm
        action={vi.fn()}
        trip={{ ...TRIP, startDate: null, endDate: "not-a-date" }}
      />,
    );

    expect(screen.getByLabelText("Start date")).toHaveValue("");
    expect(screen.getByLabelText("End date")).toHaveValue("");
  });
});
