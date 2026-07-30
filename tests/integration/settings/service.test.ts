import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { users } from "@/db/schema";
import { SettingsService } from "@/server/settings/service";
import type { PublicUser } from "@/server/auth/user-repository";

const admin: PublicUser = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Admin",
  email: "admin@example.com",
  role: "ADMIN",
  createdAt: new Date(),
};

const customer: PublicUser = {
  ...admin,
  id: "00000000-0000-4000-8000-000000000002",
  email: "customer@example.com",
  role: "CUSTOMER",
};

describe("SettingsService", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;
  let service: SettingsService;

  beforeEach(async () => {
    const testDatabase = await createTestDatabase();
    db = testDatabase.db;
    close = testDatabase.close;
    await db.insert(users).values([
      {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        passwordHash: "hash",
        role: "ADMIN",
      },
      {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        passwordHash: "hash",
        role: "CUSTOMER",
      },
    ]);
    service = new SettingsService(db);
  });

  afterEach(async () => close());

  it("returns all 17 authoritative settings to an admin", async () => {
    const settings = await service.getAdminSettings(admin);
    expect(Object.keys(settings)).toHaveLength(17);
    expect(settings).toMatchObject({
      shop_name: "Twinkle Heart",
      chatbot_match_threshold: 0.55,
      maximum_image_upload_bytes: 4_194_304,
    });
  });

  it("updates validated values as one current source", async () => {
    const updated = await service.update(admin, {
      shop_name: "Twinkle Heart Studio",
      inner_city_shipping_fee_vnd: 25_000,
    });
    expect(updated.shop_name).toBe("Twinkle Heart Studio");
    expect(
      (await service.getCheckoutSettings(customer)).inner_city_shipping_fee_vnd,
    ).toBe(25_000);
  });

  it("rejects customer administration and persists no change", async () => {
    await expect(
      service.update(customer, { shop_name: "Wrong" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect((await service.getAdminSettings(admin)).shop_name).toBe(
      "Twinkle Heart",
    );
  });

  it("rejects invalid settings without partial changes", async () => {
    await expect(
      service.update(admin, {
        shop_name: "Changed",
        chatbot_match_threshold: 2,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect((await service.getAdminSettings(admin)).shop_name).toBe(
      "Twinkle Heart",
    );
  });

  it("returns only explicitly public values to storefront consumers", async () => {
    const settings = await service.getPublicSettings();
    expect(settings).toEqual({
      shop_name: "Twinkle Heart",
      instagram_url: "https://www.instagram.com/twinkleheart.shop",
    });
    expect(settings).not.toHaveProperty("bank_account_number");
  });
});
