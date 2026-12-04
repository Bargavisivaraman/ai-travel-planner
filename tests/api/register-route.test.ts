import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";

const findUniqueMock = vi.fn();
const createMock = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: (...a: unknown[]) => findUniqueMock(...a),
      create: (...a: unknown[]) => createMock(...a),
    },
  },
}));

import { POST } from "@/app/api/register/route";

function request(body: unknown) {
  return new Request("http://test.local/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const VALID = {
  name: "Bargavi",
  email: "NEW@Example.com",
  password: "supersecret1",
};

beforeEach(() => {
  findUniqueMock.mockReset();
  createMock.mockReset();
});

describe("POST /api/register", () => {
  it("rejects invalid input with the schema's message", async () => {
    const res = await POST(request({ ...VALID, email: "not-an-email" }));

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeTruthy();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("refuses an email that already has an account", async () => {
    findUniqueMock.mockResolvedValue({ id: "u1" });

    const res = await POST(request(VALID));

    expect(res.status).toBe(409);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("creates the user with a lowercased email and a hashed password", async () => {
    findUniqueMock.mockResolvedValue(null);
    createMock.mockResolvedValue({ id: "u1" });

    const res = await POST(request(VALID));

    expect(res.status).toBe(201);
    const { data } = createMock.mock.calls[0][0] as {
      data: { name: string; email: string; password: string };
    };
    expect(data.email).toBe("new@example.com");
    expect(data.password).not.toBe(VALID.password);
    await expect(bcrypt.compare(VALID.password, data.password)).resolves.toBe(true);
  });

  it("maps a lost unique-constraint race to 409, not 500", async () => {
    findUniqueMock.mockResolvedValue(null); // pre-check saw nothing...
    createMock.mockRejectedValue(
      Object.assign(new Error("Unique constraint failed"), { code: "P2002" }),
    ); // ...but a concurrent sign-up won the insert.

    const res = await POST(request(VALID));

    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error).toMatch(/already exists/);
  });

  it("keeps unexpected failures a generic 500", async () => {
    findUniqueMock.mockResolvedValue(null);
    createMock.mockRejectedValue(new Error("db down"));

    const res = await POST(request(VALID));

    expect(res.status).toBe(500);
    const body = await res.json();
    // The client never sees internal error details.
    expect(body.error).toBe("Something went wrong. Please try again.");
  });
});
