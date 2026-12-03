import { beforeEach, describe, expect, it, vi } from "vitest";

const findFirstMock = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: { trip: { findFirst: (...a: unknown[]) => findFirstMock(...a) } },
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: vi.fn(),
}));

import SharePage, { generateMetadata } from "@/app/share/[token]/page";

const TOKEN = "8f14e45f-ceea-467f-9b2d-1c5e6a7b8c9d";

function pageProps(token: string) {
  return { params: Promise.resolve({ token }) };
}

const sharedTrip = {
  id: "t1",
  title: "Tokyo Adventure",
  description: "Two weeks across Japan",
  coverImage: null,
  startDate: new Date("2026-04-01T00:00:00Z"),
  endDate: new Date("2026-04-05T00:00:00Z"),
  budget: 3000,
  currency: "USD",
  travelers: 2,
  shareToken: TOKEN,
  user: { name: "Demo Traveler" },
  cities: [{ id: "c1", name: "Tokyo", country: "Japan" }],
  days: [
    {
      id: "d1",
      dayNumber: 1,
      city: "Tokyo",
      summary: "Arrival day",
      activities: [
        {
          id: "a1",
          time: "09:00",
          title: "Senso-ji Temple",
          description: "Morning visit",
          type: "SIGHTSEEING",
        },
      ],
    },
  ],
  packing: [
    { id: "p1", name: "Passport", category: "Documents", quantity: 1 },
    { id: "p2", name: "Socks", category: "Clothing", quantity: 5 },
  ],
};

beforeEach(() => {
  findFirstMock.mockReset();
});

/** Walks a React element tree, collecting text children and host tag names
 * (components are left unrendered, so only the page's own markup shows up). */
function walk(node: unknown, texts: string[], tags: string[]) {
  if (node == null || typeof node === "boolean") return;
  if (typeof node === "string" || typeof node === "number") {
    texts.push(String(node));
    return;
  }
  if (Array.isArray(node)) {
    for (const child of node) walk(child, texts, tags);
    return;
  }
  if (typeof node === "object") {
    const el = node as { type?: unknown; props?: { children?: unknown } };
    if (typeof el.type === "string") tags.push(el.type);
    if (el.props) walk(el.props.children, texts, tags);
  }
}

describe("share page", () => {
  it("404s an unknown token", async () => {
    findFirstMock.mockResolvedValue(null);
    await expect(SharePage(pageProps(TOKEN))).rejects.toThrow("NOT_FOUND");
  });

  it("404s an empty or whitespace token without ever querying", async () => {
    await expect(SharePage(pageProps(""))).rejects.toThrow("NOT_FOUND");
    await expect(SharePage(pageProps("   "))).rejects.toThrow("NOT_FOUND");
    expect(findFirstMock).not.toHaveBeenCalled();
  });

  it("looks the trip up by its share token, never by a bare id", async () => {
    findFirstMock.mockResolvedValue(sharedTrip);
    await SharePage(pageProps(TOKEN));
    const arg = findFirstMock.mock.calls[0][0];
    expect(arg.where).toEqual({
      OR: [{ shareToken: TOKEN }, { shareSlug: TOKEN, isPublic: true }],
    });
    // Only the owner's display name is selected — never the email.
    expect(arg.include.user).toEqual({ select: { name: true } });
  });

  it("renders the shared trip read-only", async () => {
    findFirstMock.mockResolvedValue(sharedTrip);
    const element = await SharePage(pageProps(TOKEN));
    expect(element).toBeTruthy();
    const texts: string[] = [];
    const tags: string[] = [];
    walk(element, texts, tags);
    const text = texts.join(" ");
    expect(text).toContain("Tokyo Adventure");
    expect(text).toContain("Senso-ji Temple");
    expect(text).toContain("Passport");
    // No mutation controls on the public page: no forms, buttons or
    // delete affordances, and never the owner's email.
    expect(tags).not.toContain("form");
    expect(tags).not.toContain("button");
    expect(text).not.toContain("Delete");
    expect(text).not.toContain("@");
  });
});

describe("share page metadata", () => {
  it("titles unknown tokens as not found without matching null tokens", async () => {
    findFirstMock.mockResolvedValue(null);
    await expect(generateMetadata(pageProps(TOKEN))).resolves.toEqual({
      title: "Itinerary not found",
    });
    findFirstMock.mockClear();
    await expect(generateMetadata(pageProps(""))).resolves.toEqual({
      title: "Itinerary not found",
    });
    expect(findFirstMock).not.toHaveBeenCalled();
  });

  it("uses the trip title for a shared trip", async () => {
    findFirstMock.mockResolvedValue(sharedTrip);
    await expect(generateMetadata(pageProps(TOKEN))).resolves.toMatchObject({
      title: "Tokyo Adventure — Shared itinerary",
    });
  });
});
