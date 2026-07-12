import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/lib/validations";

describe("registerSchema", () => {
  it("accepts a valid registration", () => {
    const result = registerSchema.safeParse({
      name: "Marco Polo",
      email: "marco@example.com",
      password: "secret123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a one-character name", () => {
    const result = registerSchema.safeParse({
      name: "M",
      email: "marco@example.com",
      password: "secret123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = registerSchema.safeParse({
      name: "Marco",
      email: "not-an-email",
      password: "secret123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a short password", () => {
    const result = registerSchema.safeParse({
      name: "Marco",
      email: "marco@example.com",
      password: "12345",
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("accepts valid credentials", () => {
    expect(
      loginSchema.safeParse({ email: "a@b.co", password: "x" }).success
    ).toBe(true);
  });

  it("requires a non-empty password", () => {
    expect(
      loginSchema.safeParse({ email: "a@b.co", password: "" }).success
    ).toBe(false);
  });
});
