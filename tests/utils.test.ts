import { describe, expect, it } from "vitest";
import {
  cn,
  dateRange,
  formatCurrency,
  formatDate,
  initials,
  safeCallbackUrl,
  slugify,
  tripDuration,
} from "@/lib/utils";

describe("cn", () => {
  it("merges classes and resolves tailwind conflicts", () => {
    expect(cn("a", false && "b", "c")).toBe("a c");
    expect(cn("p-2", "p-4")).toBe("p-4");
  });
});

describe("formatCurrency", () => {
  it("formats whole dollars by default", () => {
    expect(formatCurrency(2500)).toBe("$2,500");
  });

  it("supports other currencies", () => {
    expect(formatCurrency(2500, "EUR")).toBe("€2,500");
  });

  it("falls back gracefully for an invalid currency code", () => {
    expect(formatCurrency(100, "NOTREAL")).toBe("NOTREAL 100");
  });
});

describe("formatDate", () => {
  it("formats a valid date in UTC", () => {
    expect(formatDate("2026-07-04T00:00:00Z")).toBe("Jul 4, 2026");
  });

  it("returns an em dash for null, undefined, or invalid input", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
  });
});

describe("dateRange", () => {
  it("joins start and end with an arrow", () => {
    expect(dateRange("2026-07-01T00:00:00Z", "2026-07-05T00:00:00Z")).toBe(
      "Jul 1, 2026 → Jul 5, 2026"
    );
  });

  it("says dates are not set when both are missing", () => {
    expect(dateRange(null, null)).toBe("Dates not set");
  });
});

describe("tripDuration", () => {
  it("counts inclusive days", () => {
    expect(tripDuration("2026-07-01", "2026-07-05")).toBe(5);
  });

  it("returns null for missing, invalid, or reversed dates", () => {
    expect(tripDuration(null, "2026-07-05")).toBeNull();
    expect(tripDuration("2026-07-05", "2026-07-01")).toBeNull();
    expect(tripDuration("bad", "2026-07-05")).toBeNull();
  });
});

describe("initials", () => {
  it("takes the first letters of up to two name parts", () => {
    expect(initials("Marco Polo")).toBe("MP");
  });

  it("falls back to the email prefix, then TP", () => {
    expect(initials(null, "zoe@example.com")).toBe("ZO");
    expect(initials()).toBe("TP");
  });
});

describe("safeCallbackUrl", () => {
  it("keeps same-site paths", () => {
    expect(safeCallbackUrl("/trips/abc123")).toBe("/trips/abc123");
    expect(safeCallbackUrl("/favorites?tab=all")).toBe("/favorites?tab=all");
  });

  it("falls back for missing values", () => {
    expect(safeCallbackUrl(null)).toBe("/dashboard");
    expect(safeCallbackUrl("")).toBe("/dashboard");
    expect(safeCallbackUrl(undefined, "/home")).toBe("/home");
  });

  it("rejects absolute and protocol-relative URLs", () => {
    expect(safeCallbackUrl("https://evil.example")).toBe("/dashboard");
    expect(safeCallbackUrl("//evil.example/phish")).toBe("/dashboard");
    expect(safeCallbackUrl("/\\evil.example")).toBe("/dashboard");
    expect(safeCallbackUrl("javascript:alert(1)")).toBe("/dashboard");
  });
});

describe("slugify", () => {
  it("lowercases, strips punctuation, and hyphenates", () => {
    expect(slugify("Summer in Paris, 2026!")).toBe("summer-in-paris-2026");
  });

  it("collapses repeated separators and trims edge hyphens", () => {
    expect(slugify("  --Tokyo__Trip--  ")).toBe("tokyo-trip");
  });
});
