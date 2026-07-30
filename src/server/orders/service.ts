import { and, eq } from "drizzle-orm";
import type { PgliteAppDatabase } from "@/db/client";
import {
  imageAssets,
  orderItems,
  orderStatusHistory,
  orders,
  products,
  productVariants,
} from "@/db/schema";
import { checkoutSchema } from "@/lib/validation/checkout";
import { requireAdmin, requireUser } from "@/server/auth/current-user";
import { AuthError } from "@/server/auth/service";
import type { PublicUser } from "@/server/auth/user-repository";
import { SettingsService } from "@/server/settings/service";
import { OrderRepository } from "./repository";
import { recordAnalyticsEvent } from "@/server/analytics/writer";

function validationError(error: {
  issues: Array<{ path: PropertyKey[]; message: string }>;
}) {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues)
    (fields[String(issue.path[0] ?? "form")] ??= []).push(issue.message);
  return new AuthError(
    "VALIDATION_ERROR",
    "Vui lòng kiểm tra thông tin đặt hàng.",
    400,
    fields,
  );
}
const orderCode = () =>
  `TH${Date.now().toString(36).toUpperCase()}${crypto.randomUUID().slice(0, 4).toUpperCase()}`;

export class OrderService {
  private readonly repository: OrderRepository;
  constructor(private readonly db: PgliteAppDatabase) {
    this.repository = new OrderRepository(db);
  }

  async create(actor: PublicUser | undefined, input: unknown) {
    const user = requireUser(actor);
    const parsed = checkoutSchema.safeParse(input);
    if (!parsed.success) throw validationError(parsed.error);
    const existing = await this.repository.findByIdempotency(
      user.id,
      parsed.data.idempotencyKey,
    );
    if (existing) return { order: existing, replayed: true };
    if (parsed.data.paymentProofAssetId) {
      const [proof] = await this.db
        .select()
        .from(imageAssets)
        .where(
          and(
            eq(imageAssets.id, parsed.data.paymentProofAssetId),
            eq(imageAssets.kind, "PAYMENT_PROOF"),
            eq(imageAssets.createdBy, user.id),
          ),
        )
        .limit(1);
      if (!proof)
        throw new AuthError(
          "PAYMENT_PROOF_INVALID",
          "Ảnh chuyển khoản không hợp lệ.",
          400,
        );
    }
    const resolved = [] as Array<{
      productId: string;
      variantId: string | null;
      productName: string;
      variantName: string | null;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }>;
    const unavailable: string[] = [];
    for (const item of parsed.data.items) {
      const [product] = await this.db
        .select()
        .from(products)
        .where(eq(products.id, item.productId))
        .limit(1);
      if (
        !product ||
        !product.isActive ||
        product.availabilityStatus === "OUT_OF_STOCK" ||
        item.quantity > product.maxQuantityPerOrder
      ) {
        unavailable.push(product?.name ?? item.productId);
        continue;
      }
      let variant: typeof productVariants.$inferSelect | undefined;
      if (item.variantId) {
        [variant] = await this.db
          .select()
          .from(productVariants)
          .where(
            and(
              eq(productVariants.id, item.variantId),
              eq(productVariants.productId, product.id),
              eq(productVariants.isActive, true),
            ),
          )
          .limit(1);
        if (!variant) {
          unavailable.push(product.name);
          continue;
        }
      } else {
        const activeVariants = await this.db
          .select({ id: productVariants.id })
          .from(productVariants)
          .where(
            and(
              eq(productVariants.productId, product.id),
              eq(productVariants.isActive, true),
            ),
          )
          .limit(1);
        if (activeVariants.length) {
          unavailable.push(product.name);
          continue;
        }
      }
      const unitPrice = variant?.priceOverride ?? product.basePrice;
      resolved.push({
        productId: product.id,
        variantId: variant?.id ?? null,
        productName: product.name,
        variantName: variant?.name ?? null,
        unitPrice,
        quantity: item.quantity,
        lineTotal: unitPrice * item.quantity,
      });
    }
    if (unavailable.length)
      throw new AuthError(
        "ITEMS_UNAVAILABLE",
        `Một số sản phẩm không còn khả dụng: ${unavailable.join(", ")}`,
        409,
        { items: unavailable },
      );
    const settings = await new SettingsService(this.db).getCheckoutSettings(
      user,
    );
    const deliveryFee =
      parsed.data.deliveryMethod === "PICKUP"
        ? 0
        : parsed.data.deliveryMethod === "INNER_CITY"
          ? settings.inner_city_shipping_fee_vnd
          : settings.outer_city_shipping_fee_vnd;
    const subtotal = resolved.reduce((sum, item) => sum + item.lineTotal, 0);
    try {
      const order = await this.db.transaction(async (tx) => {
        const [created] = await tx
          .insert(orders)
          .values({
            code: orderCode(),
            userId: user.id,
            idempotencyKey: parsed.data.idempotencyKey,
            recipientName: parsed.data.recipientName,
            phone: parsed.data.phone,
            address:
              parsed.data.deliveryMethod === "PICKUP"
                ? null
                : parsed.data.address,
            deliveryMethod: parsed.data.deliveryMethod,
            paymentMethod: parsed.data.paymentMethod,
            paymentProofAssetId: parsed.data.paymentProofAssetId,
            paymentProofStatus:
              parsed.data.paymentMethod === "BANK_TRANSFER"
                ? "UPLOADED"
                : "NOT_REQUIRED",
            subtotal,
            deliveryFee,
            total: subtotal + deliveryFee,
          })
          .returning();
        await tx
          .insert(orderItems)
          .values(resolved.map((item) => ({ orderId: created.id, ...item })));
        await tx.insert(orderStatusHistory).values({
          orderId: created.id,
          previousStatus: null,
          newStatus: "PENDING_CONFIRMATION",
          changedByUserId: user.id,
        });
        return created;
      });
      await recordAnalyticsEvent(this.db, {
        eventName: "order_created",
        userId: user.id,
        orderId: order.id,
        metadata: {
          deliveryMethod: order.deliveryMethod,
          paymentMethod: order.paymentMethod,
          itemCount: resolved.length,
          total: order.total,
        },
      });
      return { order, replayed: false };
    } catch (error) {
      const replay = await this.repository.findByIdempotency(
        user.id,
        parsed.data.idempotencyKey,
      );
      if (replay) return { order: replay, replayed: true };
      throw error;
    }
  }

  async listMine(actor: PublicUser | undefined) {
    return this.repository.listForUser(requireUser(actor).id);
  }
  async getMine(actor: PublicUser | undefined, code: string) {
    const user = requireUser(actor);
    const order = await this.repository.getByCode(code);
    if (!order || (user.role !== "ADMIN" && order.userId !== user.id))
      throw new AuthError("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.", 404);
    return order;
  }
  async listAdmin(actor: PublicUser | undefined) {
    requireAdmin(actor);
    return this.repository.listAll();
  }
  async updateStatus(
    actor: PublicUser | undefined,
    id: string,
    status: unknown,
  ) {
    const admin = requireAdmin(actor);
    const allowed = [
      "PENDING_CONFIRMATION",
      "CONFIRMED",
      "PREPARING",
      "SHIPPING",
      "COMPLETED",
      "CANCELLED",
    ] as const;
    if (!allowed.includes(status as (typeof allowed)[number]))
      throw new AuthError("VALIDATION_ERROR", "Trạng thái không hợp lệ.", 400);
    const [current] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);
    if (!current)
      throw new AuthError("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.", 404);
    return this.db.transaction(async (tx) => {
      const [order] = await tx
        .update(orders)
        .set({
          status: status as (typeof allowed)[number],
          updatedAt: new Date(),
        })
        .where(eq(orders.id, id))
        .returning();
      await tx.insert(orderStatusHistory).values({
        orderId: id,
        previousStatus: current.status,
        newStatus: status as (typeof allowed)[number],
        changedByUserId: admin.id,
      });
      return order;
    });
  }

  async reviewPaymentProof(
    actor: PublicUser | undefined,
    id: string,
    accepted: boolean,
    note?: string,
  ) {
    requireAdmin(actor);
    const [current] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);
    if (!current || current.paymentMethod !== "BANK_TRANSFER")
      throw new AuthError(
        "ORDER_NOT_FOUND",
        "Không tìm thấy đơn chuyển khoản.",
        404,
      );
    const [order] = await this.db
      .update(orders)
      .set({
        paymentProofStatus: accepted ? "ACCEPTED" : "REJECTED",
        paymentProofNote: note?.trim().slice(0, 500) || null,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();
    return order;
  }
}

export class OrderProductReferenceChecker {
  constructor(private readonly db: PgliteAppDatabase) {}
  async hasOrderItems(productId: string) {
    const rows = await this.db
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(eq(orderItems.productId, productId))
      .limit(1);
    return rows.length > 0;
  }
}
