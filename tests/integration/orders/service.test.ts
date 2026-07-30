import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import {
  imageAssets,
  orderPaymentProofRevisions,
  orderPaymentProofReviews,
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
  it("enforces the status transition graph and records valid changes", async () => {
    const [admin] = await db
      .insert(users)
      .values({
        name: "Admin",
        email: "admin@example.com",
        passwordHash: "x",
        role: "ADMIN",
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });
    const service = new OrderService(db);
    const { order } = await service.create(user, input);

    await expect(
      service.updateStatus(admin, order.id, "SHIPPING"),
    ).rejects.toMatchObject({ code: "INVALID_STATUS_TRANSITION", status: 409 });
    const confirmed = await service.updateStatus(
      admin,
      order.id,
      "CONFIRMED",
      "Đã gọi khách",
    );
    expect(confirmed.status).toBe("CONFIRMED");
    await expect(
      service.updateStatus(admin, order.id, "COMPLETED"),
    ).rejects.toMatchObject({ code: "INVALID_STATUS_TRANSITION", status: 409 });
  });
  it("preserves proof revisions when a customer replaces a rejected proof", async () => {
    const [admin] = await db
      .insert(users)
      .values({
        name: "Admin",
        email: "proof-admin@example.com",
        passwordHash: "x",
        role: "ADMIN",
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });
    const createProof = async (name: string) => {
      const [asset] = await db
        .insert(imageAssets)
        .values({
          kind: "PAYMENT_PROOF",
          provider: "local",
          storageKey: `proofs/${name}`,
          storedName: name,
          originalName: name,
          mimeType: "image/png",
          sizeBytes: 100,
          createdBy: user.id,
        })
        .returning();
      return asset;
    };
    const original = await createProof("original.png");
    const service = new OrderService(db);
    const { order } = await service.create(user, {
      ...input,
      paymentMethod: "BANK_TRANSFER",
      paymentProofAssetId: original.id,
    });
    await service.reviewPaymentProof(admin, order.id, false, "Ảnh mờ");
    const replacement = await createProof("replacement.png");

    const updated = await service.replacePaymentProof(user, order.code, {
      paymentProofAssetId: replacement.id,
    });
    const revisions = await db
      .select()
      .from(orderPaymentProofRevisions)
      .where(eq(orderPaymentProofRevisions.orderId, order.id));

    expect(updated.paymentProofStatus).toBe("UPLOADED");
    expect(updated.paymentProofAssetId).toBe(replacement.id);
    expect(revisions).toHaveLength(2);
    const originalRevision = revisions.find(
      (revision) => revision.assetId === original.id,
    );
    expect(originalRevision).toMatchObject({
      status: "UPLOADED",
    });
    expect(originalRevision?.supersededAt).toBeInstanceOf(Date);
    const reviews = await db
      .select()
      .from(orderPaymentProofReviews)
      .where(
        eq(orderPaymentProofReviews.proofRevisionId, originalRevision!.id),
      );
    expect(reviews).toHaveLength(1);
    expect(reviews[0]).toMatchObject({ result: "REJECTED", note: "Ảnh mờ" });
  });
});
