import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { productCategories, products, productVariants } from "@/db/schema";
import { ProductService } from "@/server/products/service";
import type { PublicUser } from "@/server/auth/user-repository";

const admin: PublicUser = {
  id: crypto.randomUUID(),
  name: "Admin",
  email: "admin@example.com",
  role: "ADMIN",
  createdAt: new Date(),
};
const customer: PublicUser = {
  ...admin,
  id: crypto.randomUUID(),
  role: "CUSTOMER",
};

describe("ProductService", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;
  let categoryId: string;
  let input: Record<string, unknown>;

  beforeEach(async () => {
    const testDatabase = await createTestDatabase();
    db = testDatabase.db;
    close = testDatabase.close;
    const [category] = await db
      .insert(productCategories)
      .values({ name: "Phụ kiện", slug: "phu-kien" })
      .returning();
    categoryId = category.id;
    input = {
      name: "Nơ đan len",
      slug: "no-dan-len",
      description: "Nơ thủ công",
      categoryId,
      basePrice: 35000,
      isActive: true,
      isBestSeller: true,
      availabilityStatus: "AVAILABLE",
      maxQuantityPerOrder: 5,
      variants: [{ name: "Hồng", priceOverride: 39000, isActive: true }],
      unexpected: "ignored",
    };
  });

  afterEach(async () => close());

  it("creates a product and only maps allowed fields", async () => {
    const product = await new ProductService(db).create(admin, input);
    expect(product.slug).toBe("no-dan-len");
    expect(product).not.toHaveProperty("unexpected");
    const [variant] = await db.select().from(productVariants);
    expect(variant.priceOverride).toBe(39000);
  });

  it("requires an admin", async () => {
    await expect(
      new ProductService(db).create(customer, input),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("returns a field error for a duplicate slug", async () => {
    const service = new ProductService(db);
    await service.create(admin, input);
    await expect(
      service.create(admin, { ...input, name: "Trùng" }),
    ).rejects.toMatchObject({
      code: "PRODUCT_SLUG_EXISTS",
      fieldErrors: { slug: ["Slug này đã được sử dụng."] },
    });
  });

  it("replaces variants during edit", async () => {
    const service = new ProductService(db);
    const product = await service.create(admin, input);
    await service.update(admin, product.id, {
      ...input,
      variants: [{ name: "Tím", priceOverride: null, isActive: true }],
    });
    const variants = await db.select().from(productVariants);
    expect(
      variants
        .filter((variant) => variant.isActive)
        .map((variant) => variant.name),
    ).toEqual(["Tím"]);
    expect(variants.find((variant) => variant.name === "Hồng")?.isActive).toBe(
      false,
    );
  });

  it("deletes an unreferenced product", async () => {
    const service = new ProductService(db);
    const product = await service.create(admin, input);
    await expect(service.remove(admin, product.id)).resolves.toEqual({
      deleted: true,
    });
    expect(await db.select().from(products)).toHaveLength(0);
  });

  it("rejects deletion but permits deactivation when referenced", async () => {
    const service = new ProductService(db, { hasOrderItems: async () => true });
    const product = await service.create(admin, input);
    await expect(service.remove(admin, product.id)).rejects.toMatchObject({
      code: "PRODUCT_REFERENCED",
      status: 409,
    });
    const deactivated = await service.deactivate(admin, product.id);
    expect(deactivated.isActive).toBe(false);
  });
});
