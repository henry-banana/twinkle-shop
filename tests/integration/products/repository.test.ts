import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { productCategories, products, productVariants } from "@/db/schema";
import { ProductRepository } from "@/server/products/repository";

describe("ProductRepository", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;
  let repository: ProductRepository;

  beforeEach(async () => {
    const testDatabase = await createTestDatabase();
    db = testDatabase.db;
    close = testDatabase.close;
    repository = new ProductRepository(db);

    const [accessories, flowers] = await db
      .insert(productCategories)
      .values([
        { name: "Phụ kiện", slug: "phu-kien" },
        { name: "Hoa len", slug: "hoa-len" },
      ])
      .returning();
    const [bow, flower, hidden] = await db
      .insert(products)
      .values([
        {
          categoryId: accessories.id,
          name: "Nơ đan len",
          slug: "no-dan-len",
          description: "Nơ thủ công",
          basePrice: 35_000,
          isBestSeller: true,
        },
        {
          categoryId: flowers.id,
          name: "Hoa len",
          slug: "hoa-len",
          description: "Hoa thủ công",
          basePrice: 90_000,
        },
        {
          categoryId: accessories.id,
          name: "Ẩn",
          slug: "an",
          description: "Không công khai",
          basePrice: 1,
          isActive: false,
          isBestSeller: true,
        },
      ])
      .returning();
    await db.insert(productVariants).values([
      { productId: bow.id, name: "Hồng", sortOrder: 1 },
      { productId: bow.id, name: "Đã ẩn", isActive: false, sortOrder: 2 },
      { productId: flower.id, name: "Mặc định", sortOrder: 1 },
      { productId: hidden.id, name: "Mặc định", sortOrder: 1 },
    ]);
  });

  afterEach(async () => close());

  it("returns only active explicit bestsellers", async () => {
    const result = await repository.listPublicProducts({ bestseller: true });
    expect(result.map((product) => product.name)).toEqual(["Nơ đan len"]);
  });

  it("filters by active category slug", async () => {
    const result = await repository.listPublicProducts({ category: "hoa-len" });
    expect(result.map((product) => product.slug)).toEqual(["hoa-len"]);
  });

  it("omits inactive variants from public products", async () => {
    const product = await repository.getPublicProductBySlug("no-dan-len");
    expect(product?.variants.map((variant) => variant.name)).toEqual(["Hồng"]);
  });

  it("enforces a unique product slug", async () => {
    const [category] = await db.select().from(productCategories).limit(1);
    await expect(
      db.insert(products).values({
        categoryId: category.id,
        name: "Duplicate",
        slug: "no-dan-len",
        description: "Duplicate",
        basePrice: 1,
      }),
    ).rejects.toThrow();
  });

  it("bounds storefront pages at 24 and admin pages at 20 by default", async () => {
    const [category] = await db.select().from(productCategories).limit(1);
    await db.insert(products).values(
      Array.from({ length: 30 }, (_, index) => ({
        categoryId: category.id,
        name: `Paged ${index}`,
        slug: `paged-${index}`,
        description: `Paged ${index}`,
        basePrice: 10_000 + index,
      })),
    );

    expect(await repository.listPublicProducts()).toHaveLength(24);
    expect(await repository.listPublicProducts({ page: 2 })).toHaveLength(8);
    expect(await repository.listAdminProducts()).toHaveLength(20);
    expect(await repository.listAdminProducts({ page: 2 })).toHaveLength(13);
  });
});
