import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import {
  handleLoginRequest,
  handleRegisterRequest,
  handleSessionRequest,
} from "@/server/auth/http";
import { requireAdmin } from "@/server/auth/current-user";

describe("authentication HTTP contract", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;

  beforeEach(async () => {
    const testDatabase = await createTestDatabase();
    db = testDatabase.db;
    close = testDatabase.close;
  });

  afterEach(async () => close());

  it("registers with the shared result shape and secure cookie attributes", async () => {
    const response = await handleRegisterRequest(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Lan",
          email: "lan@example.com",
          password: "long-password",
          passwordConfirmation: "long-password",
        }),
      }),
      db,
      false,
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: { user: { email: "lan@example.com", role: "CUSTOMER" } },
    });
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("twinkle_session=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
  });

  it("returns the same generic login error for unknown credentials", async () => {
    const response = await handleLoginRequest(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "missing@example.com",
          password: "wrong-password",
        }),
      }),
      db,
      false,
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      success: false,
      error: {
        code: "AUTH_INVALID_CREDENTIALS",
        message: "Email hoặc mật khẩu không chính xác.",
      },
    });
  });

  it("returns public session identity without a token or password hash", async () => {
    const registerResponse = await handleRegisterRequest(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Lan",
          email: "lan@example.com",
          password: "long-password",
          passwordConfirmation: "long-password",
        }),
      }),
      db,
      false,
    );
    const cookie = registerResponse.headers.get("set-cookie") ?? "";
    const response = await handleSessionRequest(
      new Request("http://localhost/api/auth/session", {
        headers: { cookie },
      }),
      db,
    );
    const body = await response.json();

    expect(body).toMatchObject({
      success: true,
      data: { user: { email: "lan@example.com" } },
    });
    expect(JSON.stringify(body)).not.toMatch(/passwordHash|token/i);
  });

  it("denies a CUSTOMER at the admin guard", () => {
    expect(() =>
      requireAdmin({
        id: "customer-id",
        name: "Lan",
        email: "lan@example.com",
        role: "CUSTOMER",
        createdAt: new Date(),
      }),
    ).toThrow(expect.objectContaining({ code: "FORBIDDEN", status: 403 }));
  });
});
