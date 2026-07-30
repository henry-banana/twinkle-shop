import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import {
  productCategories,
  products,
  productVariants,
  users,
} from "@/db/schema";
import { OrderService } from "@/server/orders/service";
import type { PublicUser } from "@/server/auth/user-repository";

describe("OrderService", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;
  let user: PublicUser;
  let productId: string;
  let variantId: string;
  let input: Record<string, unknown>;
  beforeEach(async () => {
    const test = await createTestDatabase();
    db = test.db;
    close = test.close;
    [user] = await db
      .insert(users)
      .values({ name: "Lan", email: "lan@example.com", passwordHash: "x" })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });
    const [category] = await db
      .insert(productCategories)
      .values({ name: "Phụ kiện", slug: "phu-kien" })
      .returning();
    const [product] = await db
      .insert(products)
      .values({
        categoryId: category.id,
        name: "Nơ",
        slug: "no",
        description: "Nơ",
        basePrice: 35000,
      })
      .returning();
    productId = product.id;
    const [variant] = await db
      .insert(productVariants)
      .values({ productId, name: "Hồng", priceOverride: 39000 })
      .returning();
    variantId = variant.id;
    input = {
      recipientName: "Lan Anh",
      phone: "0901234567",
      address: "123 Đường A",
      deliveryMethod: "INNER_CITY",
      paymentMethod: "COD",
      paymentProofAssetId: null,
      idempotencyKey: crypto.randomUUID(),
      items: [{ productId, variantId, quantity: 2 }],
    };
  });
  afterEach(async () => close());
  it("recalculates price and delivery fee on the server", async () => {
    const { order } = await new OrderService(db).create(user, input);
    expect(order.subtotal).toBe(78000);
    expect(order.deliveryFee).toBe(20000);
    expect(order.total).toBe(98000);
  });
  it("replays the same idempotency key", async () => {
    const service = new OrderService(db);
    const first = await service.create(user, input);
    const second = await service.create(user, input);
    expect(second.replayed).toBe(true);
    expect(second.order.id).toBe(first.order.id);
  });
  it("rejects unavailable items", async () => {
    await db.update(products).set({ isActive: false });
    await expect(
      new OrderService(db).create(user, input),
    ).rejects.toMatchObject({ code: "ITEMS_UNAVAILABLE", status: 409 });
  });
});
