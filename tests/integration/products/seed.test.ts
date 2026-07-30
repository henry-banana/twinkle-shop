import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { productCategories, products } from "@/db/schema";
import { seedProducts } from "@/db/seed/products";

describe("seedProducts", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;

  beforeEach(async () => {
    const testDatabase = await createTestDatabase();
    db = testDatabase.db;
    close = testDatabase.close;
  });
  afterEach(async () => close());

  it("seeds the corrected six-product catalog idempotently", async () => {
    await seedProducts(db);
    await seedProducts(db);
    const allProducts = await db.select().from(products);
    const allCategories = await db.select().from(productCategories);
    expect(allProducts).toHaveLength(6);
    expect(allProducts.filter((product) => product.isBestSeller)).toHaveLength(
      2,
    );
    expect(allCategories.map((category) => category.name).sort()).toEqual(
      ["Phụ kiện", "Hoa len", "Thú bông", "Đồ trang trí"].sort(),
    );

    const [flowers] = await db
      .select()
      .from(productCategories)
      .where(eq(productCategories.slug, "hoa-len"));
    const [decor] = await db
      .select()
      .from(productCategories)
      .where(eq(productCategories.slug, "do-trang-tri"));
    const [cherry] = await db
      .select()
      .from(products)
      .where(eq(products.slug, "bo-hoa-anh-dao-mong-mo"));
    const [tulip] = await db
      .select()
      .from(products)
      .where(eq(products.slug, "chau-tulip-chua-lanh"));
    expect(cherry.categoryId).toBe(flowers.id);
    expect(tulip.categoryId).toBe(decor.id);
  });
});
