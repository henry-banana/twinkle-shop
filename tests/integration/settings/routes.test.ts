import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { users } from "@/db/schema";
import { hashPassword } from "@/server/auth/password";
import { AuthService } from "@/server/auth/service";
import {
  handleAdminSettingsRequest,
  handlePublicSettingsRequest,
} from "@/server/settings/http";

describe("settings HTTP contract", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;

  beforeEach(async () => {
    const testDatabase = await createTestDatabase();
    db = testDatabase.db;
    close = testDatabase.close;
  });

  afterEach(async () => close());

  it("exposes only the safe storefront projection", async () => {
    const response = await handlePublicSettingsRequest(db);
    expect(await response.json()).toEqual({
      success: true,
      data: {
        settings: {
          shop_name: "Twinkle Heart",
          instagram_url: "https://www.instagram.com/twinkleheart.shop",
        },
      },
    });
  });

  it("lets an authenticated admin update settings", async () => {
    await db.insert(users).values({
      name: "Admin",
      email: "admin@example.com",
      passwordHash: await hashPassword("long-password"),
      role: "ADMIN",
    });
    const session = await new AuthService(db).login({
      email: "admin@example.com",
      password: "long-password",
    });
    const response = await handleAdminSettingsRequest(
      new Request("http://localhost/api/admin/settings", {
        method: "PATCH",
        headers: {
          cookie: `twinkle_session=${session.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ shop_name: "Twinkle Studio" }),
      }),
      db,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: { settings: { shop_name: "Twinkle Studio" } },
    });
  });

  it("denies a customer update without exposing settings", async () => {
    const session = await new AuthService(db).register({
      name: "Lan",
      email: "lan@example.com",
      password: "long-password",
      passwordConfirmation: "long-password",
    });
    const response = await handleAdminSettingsRequest(
      new Request("http://localhost/api/admin/settings", {
        method: "PATCH",
        headers: {
          cookie: `twinkle_session=${session.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ shop_name: "Wrong" }),
      }),
      db,
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "Bạn không có quyền thực hiện thao tác này.",
      },
    });
  });
});
