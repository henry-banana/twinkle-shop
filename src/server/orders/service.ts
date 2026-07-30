import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import type { PgliteAppDatabase } from "@/db/client";
import {
  analyticsEvents,
  imageAssets,
  orderItems,
  orderPaymentProofRevisions,
  orderPaymentProofReviews,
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
import {
  recordAnalyticsEvent,
  settleAnalyticsOperation,
} from "@/server/analytics/writer";
import { enforceRateLimitPolicy } from "@/server/rate-limit";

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
const allowedStatusTransitions = {
  PENDING_CONFIRMATION: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
} as const;
const proofReplacementSchema = z.object({
  paymentProofAssetId: z.string().uuid(),
});

export class OrderService {
  private readonly repository: OrderRepository;
  constructor(private readonly db: PgliteAppDatabase) {
    this.repository = new OrderRepository(db);
  }

  async create(actor: PublicUser | undefined, input: unknown) {
    const user = requireUser(actor);
    enforceRateLimitPolicy("orders", user.id);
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
      if (!proof) {
        await this.recordCreationFailure(
          user.id,
          parsed.data.idempotencyKey,
          "PAYMENT_PROOF_INVALID",
        );
        throw new AuthError(
          "PAYMENT_PROOF_INVALID",
          "Ảnh chuyển khoản không hợp lệ.",
          400,
        );
      }
      const [usedProof] = await this.db
        .select({ id: orderPaymentProofRevisions.id })
        .from(orderPaymentProofRevisions)
        .where(
          eq(
            orderPaymentProofRevisions.assetId,
            parsed.data.paymentProofAssetId,
          ),
        )
        .limit(1);
      if (usedProof) {
        await this.recordCreationFailure(
          user.id,
          parsed.data.idempotencyKey,
          "PAYMENT_PROOF_ALREADY_USED",
        );
        throw new AuthError(
          "PAYMENT_PROOF_ALREADY_USED",
          "Ảnh thanh toán đã được dùng cho một đơn khác.",
          409,
        );
      }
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
    const unavailable: Array<{ name: string; identity: string }> = [];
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
        unavailable.push({
          name: product?.name ?? item.productId,
          identity: `${item.productId}:${item.variantId ?? "default"}`,
        });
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
          unavailable.push({
            name: product.name,
            identity: `${item.productId}:${item.variantId}`,
          });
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
          unavailable.push({
            name: product.name,
            identity: `${item.productId}:default`,
          });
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
    if (unavailable.length) {
      await this.recordCreationFailure(
        user.id,
        parsed.data.idempotencyKey,
        "ITEMS_UNAVAILABLE",
      );
      throw new AuthError(
        "ITEMS_UNAVAILABLE",
        `Một số sản phẩm không còn khả dụng: ${unavailable.map((item) => item.name).join(", ")}`,
        409,
        {
          items: unavailable.map((item) => item.name),
          itemIdentities: unavailable.map((item) => item.identity),
        },
      );
    }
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
        if (created.paymentProofAssetId)
          await tx.insert(orderPaymentProofRevisions).values({
            orderId: created.id,
            assetId: created.paymentProofAssetId,
            uploadedByUserId: user.id,
          });
        return created;
      });
      await settleAnalyticsOperation(
        recordAnalyticsEvent(this.db, {
          eventName: "order_created",
          userId: user.id,
          orderId: order.id,
        }),
      );
      return { order, replayed: false };
    } catch (error) {
      const replay = await this.repository.findByIdempotency(
        user.id,
        parsed.data.idempotencyKey,
      );
      if (replay) return { order: replay, replayed: true };
      await settleAnalyticsOperation(
        this.recordCreationFailure(
          user.id,
          parsed.data.idempotencyKey,
          error instanceof AuthError ? error.code : "INTERNAL_ERROR",
        ),
      );
      throw error;
    }
  }

  private async recordCreationFailure(
    userId: string,
    idempotencyKey: string,
    errorCode: string,
  ) {
    const [existing] = await this.db
      .select({ id: analyticsEvents.id })
      .from(analyticsEvents)
      .where(
        and(
          eq(analyticsEvents.eventName, "order_creation_failed"),
          eq(analyticsEvents.userId, userId),
          eq(analyticsEvents.sessionId, idempotencyKey),
        ),
      )
      .limit(1);
    if (existing) return;
    await recordAnalyticsEvent(this.db, {
      eventName: "order_creation_failed",
      userId,
      sessionId: idempotencyKey,
      metadata: { reason: errorCode },
    });
  }

  async listMine(actor: PublicUser | undefined, page = 1) {
    return this.repository.listForUser(requireUser(actor).id, { page });
  }
  async getMine(actor: PublicUser | undefined, code: string) {
    const user = requireUser(actor);
    const order =
      user.role === "ADMIN"
        ? await this.repository.getByCode(code)
        : await this.repository.getByCodeForUser(code, user.id);
    if (!order)
      throw new AuthError("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.", 404);
    return order;
  }
  async listAdmin(
    actor: PublicUser | undefined,
    filters?: {
      q?: string;
      status?: string;
      paymentMethod?: string;
      page?: number;
    },
  ) {
    requireAdmin(actor);
    const statuses = Object.keys(allowedStatusTransitions);
    const paymentMethods = ["COD", "BANK_TRANSFER"];
    return this.repository.listAll({
      q: filters?.q?.trim().slice(0, 120) || undefined,
      status: statuses.includes(filters?.status ?? "")
        ? (filters!.status as (typeof orders.$inferSelect)["status"])
        : undefined,
      paymentMethod: paymentMethods.includes(filters?.paymentMethod ?? "")
        ? (filters!
            .paymentMethod as (typeof orders.$inferSelect)["paymentMethod"])
        : undefined,
      page: filters?.page,
    });
  }
  async getAdmin(actor: PublicUser | undefined, id: string) {
    requireAdmin(actor);
    const order = await this.repository.getById(id);
    if (!order)
      throw new AuthError("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.", 404);
    return order;
  }
  async updateStatus(
    actor: PublicUser | undefined,
    id: string,
    status: unknown,
    note?: string,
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
    if (!allowedStatusTransitions[current.status].includes(status as never))
      throw new AuthError(
        "INVALID_STATUS_TRANSITION",
        `Không thể chuyển từ ${current.status} sang ${String(status)}.`,
        409,
      );
    return this.db.transaction(async (tx) => {
      const [order] = await tx
        .update(orders)
        .set({
          status: status as (typeof allowed)[number],
          updatedAt: new Date(),
        })
        .where(and(eq(orders.id, id), eq(orders.status, current.status)))
        .returning();
      if (!order)
        throw new AuthError(
          "ORDER_STATUS_CONFLICT",
          "Đơn hàng vừa được cập nhật. Vui lòng tải lại.",
          409,
        );
      await tx.insert(orderStatusHistory).values({
        orderId: id,
        previousStatus: current.status,
        newStatus: status as (typeof allowed)[number],
        changedByUserId: admin.id,
        note: note?.trim().slice(0, 500) || null,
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
    const admin = requireAdmin(actor);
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
    if (current.paymentProofStatus !== "UPLOADED")
      throw new AuthError(
        "INVALID_PROOF_TRANSITION",
        "Ảnh thanh toán này đã được duyệt.",
        409,
      );
    return this.db.transaction(async (tx) => {
      const reviewedAt = new Date();
      const [order] = await tx
        .update(orders)
        .set({
          paymentProofStatus: accepted ? "ACCEPTED" : "REJECTED",
          paymentProofNote: note?.trim().slice(0, 500) || null,
          updatedAt: reviewedAt,
        })
        .where(
          and(eq(orders.id, id), eq(orders.paymentProofStatus, "UPLOADED")),
        )
        .returning();
      if (!order)
        throw new AuthError(
          "PROOF_REVIEW_CONFLICT",
          "Ảnh thanh toán vừa được duyệt. Vui lòng tải lại.",
          409,
        );
      const [revision] = await tx
        .select({ id: orderPaymentProofRevisions.id })
        .from(orderPaymentProofRevisions)
        .where(
          and(
            eq(orderPaymentProofRevisions.orderId, id),
            eq(orderPaymentProofRevisions.assetId, order.paymentProofAssetId!),
            isNull(orderPaymentProofRevisions.supersededAt),
          ),
        )
        .limit(1);
      if (!revision)
        throw new AuthError(
          "PROOF_REVISION_NOT_FOUND",
          "Không tìm thấy phiên bản ảnh thanh toán.",
          409,
        );
      await tx.insert(orderPaymentProofReviews).values({
        orderId: id,
        proofRevisionId: revision.id,
        reviewedByUserId: admin.id,
        result: accepted ? "ACCEPTED" : "REJECTED",
        note: note?.trim().slice(0, 500) || null,
        createdAt: reviewedAt,
      });
      return order;
    });
  }

  async replacePaymentProof(
    actor: PublicUser | undefined,
    code: string,
    input: unknown,
  ) {
    const user = requireUser(actor);
    const parsed = proofReplacementSchema.safeParse(input);
    if (!parsed.success)
      throw new AuthError(
        "VALIDATION_ERROR",
        "Ảnh thanh toán không hợp lệ.",
        400,
      );
    const order = await this.repository.getByCodeForUser(code, user.id);
    if (
      !order ||
      order.paymentMethod !== "BANK_TRANSFER" ||
      order.paymentProofStatus !== "REJECTED"
    )
      throw new AuthError(
        "PROOF_REPLACEMENT_NOT_ALLOWED",
        "Đơn hàng chưa thể nhận ảnh thanh toán mới.",
        409,
      );
    const [asset] = await this.db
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
    if (!asset)
      throw new AuthError(
        "PAYMENT_PROOF_INVALID",
        "Ảnh thanh toán không hợp lệ.",
        400,
      );
    const [used] = await this.db
      .select({ id: orderPaymentProofRevisions.id })
      .from(orderPaymentProofRevisions)
      .where(eq(orderPaymentProofRevisions.assetId, asset.id))
      .limit(1);
    if (used)
      throw new AuthError(
        "PAYMENT_PROOF_ALREADY_USED",
        "Ảnh này đã được dùng cho một đơn hàng.",
        409,
      );
    return this.db.transaction(async (tx) => {
      const replacedAt = new Date();
      await tx
        .update(orderPaymentProofRevisions)
        .set({ supersededAt: replacedAt })
        .where(
          and(
            eq(orderPaymentProofRevisions.orderId, order.id),
            isNull(orderPaymentProofRevisions.supersededAt),
          ),
        );
      const [updated] = await tx
        .update(orders)
        .set({
          paymentProofAssetId: asset.id,
          paymentProofStatus: "UPLOADED",
          paymentProofNote: null,
          updatedAt: replacedAt,
        })
        .where(
          and(
            eq(orders.id, order.id),
            eq(orders.paymentProofStatus, "REJECTED"),
          ),
        )
        .returning();
      if (!updated)
        throw new AuthError(
          "PROOF_REPLACEMENT_CONFLICT",
          "Đơn hàng vừa được cập nhật. Vui lòng tải lại.",
          409,
        );
      await tx.insert(orderPaymentProofRevisions).values({
        orderId: order.id,
        assetId: asset.id,
        uploadedByUserId: user.id,
      });
      return updated;
    });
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
