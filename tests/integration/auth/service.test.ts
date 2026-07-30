import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase } from "@/db/client";
import type { PgliteAppDatabase } from "@/db/client";
import { AuthError, AuthService } from "@/server/auth/service";

describe("AuthService", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;
  let service: AuthService;

  beforeEach(async () => {
    const testDatabase = await createTestDatabase();
    db = testDatabase.db;
    close = testDatabase.close;
    service = new AuthService(db);
  });

  afterEach(async () => close());

  it("normalizes a unique email, creates a CUSTOMER, and returns no password hash", async () => {
    const result = await service.register({
      name: "Lan",
      email: " LAN@EXAMPLE.COM ",
      password: "long-password",
      passwordConfirmation: "long-password",
    });

    expect(result.user).toMatchObject({
      email: "lan@example.com",
      role: "CUSTOMER",
    });
    expect(result.user).not.toHaveProperty("passwordHash");
    expect(result.token.length).toBeGreaterThanOrEqual(32);
  });

  it("rejects duplicate normalized email", async () => {
    await service.register({
      name: "Lan",
      email: "lan@example.com",
      password: "long-password",
      passwordConfirmation: "long-password",
    });

    await expect(
      service.register({
        name: "Other",
        email: " LAN@example.com ",
        password: "long-password",
        passwordConfirmation: "long-password",
      }),
    ).rejects.toMatchObject({ code: "EMAIL_ALREADY_EXISTS" });
  });

  it("reports a password confirmation field error before persistence", async () => {
    await expect(
      service.register({
        name: "Lan",
        email: "lan@example.com",
        password: "long-password",
        passwordConfirmation: "different-password",
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      fieldErrors: { passwordConfirmation: ["Mật khẩu xác nhận không khớp."] },
    });
  });

  it("uses the same generic error for unknown email and wrong password", async () => {
    await service.register({
      name: "Lan",
      email: "lan@example.com",
      password: "long-password",
      passwordConfirmation: "long-password",
    });

    const unknown = service.login({
      email: "missing@example.com",
      password: "long-password",
    });
    const incorrect = service.login({
      email: "lan@example.com",
      password: "wrong-password",
    });

    await expect(unknown).rejects.toEqual(
      expect.objectContaining({
        code: "AUTH_INVALID_CREDENTIALS",
        message: "Email hoặc mật khẩu không chính xác.",
      }),
    );
    await expect(incorrect).rejects.toEqual(
      expect.objectContaining({
        code: "AUTH_INVALID_CREDENTIALS",
        message: "Email hoặc mật khẩu không chính xác.",
      }),
    );
  });

  it("creates a new session on successful login", async () => {
    await service.register({
      name: "Lan",
      email: "lan@example.com",
      password: "long-password",
      passwordConfirmation: "long-password",
    });

    const result = await service.login({
      email: " LAN@example.com ",
      password: "long-password",
    });

    expect(result.token.length).toBeGreaterThanOrEqual(32);
    expect(result.user.email).toBe("lan@example.com");
  });

  it("exposes typed authentication errors", () => {
    const error = new AuthError("FORBIDDEN", "Không có quyền.", 403);
    expect(error).toMatchObject({ code: "FORBIDDEN", status: 403 });
  });
});
