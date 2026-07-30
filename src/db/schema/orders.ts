import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { products, productVariants } from "./catalog";
import { imageAssets } from "./storage";

export const deliveryMethod = pgEnum("delivery_method", [
  "PICKUP",
  "INNER_CITY",
  "OUTER_CITY",
]);
export const paymentMethod = pgEnum("payment_method", ["COD", "BANK_TRANSFER"]);
export const orderStatus = pgEnum("order_status", [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PREPARING",
  "SHIPPING",
  "COMPLETED",
  "CANCELLED",
]);
export const paymentProofStatus = pgEnum("payment_proof_status", [
  "NOT_REQUIRED",
  "UPLOADED",
  "ACCEPTED",
  "REJECTED",
]);
export const paymentProofReviewResult = pgEnum("payment_proof_review_result", [
  "ACCEPTED",
  "REJECTED",
]);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 30 }).notNull().unique(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    idempotencyKey: uuid("idempotency_key").notNull(),
    recipientName: varchar("recipient_name", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    address: text("address"),
    deliveryMethod: deliveryMethod("delivery_method").notNull(),
    paymentMethod: paymentMethod("payment_method").notNull(),
    paymentProofAssetId: uuid("payment_proof_asset_id").references(
      () => imageAssets.id,
    ),
    paymentProofStatus: paymentProofStatus("payment_proof_status")
      .default("NOT_REQUIRED")
      .notNull(),
    paymentProofNote: text("payment_proof_note"),
    status: orderStatus("status").default("PENDING_CONFIRMATION").notNull(),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull(),
    total: integer("total").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("orders_user_idempotency_idx").on(
      table.userId,
      table.idempotencyKey,
    ),
    index("orders_user_created_idx").on(table.userId, table.createdAt),
    index("orders_status_created_idx").on(table.status, table.createdAt),
  ],
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    previousStatus: orderStatus("previous_status"),
    newStatus: orderStatus("new_status").notNull(),
    changedByUserId: uuid("changed_by_user_id")
      .notNull()
      .references(() => users.id),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("order_status_history_order_idx").on(table.orderId)],
);

export const orderPaymentProofRevisions = pgTable(
  "order_payment_proof_revisions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    assetId: uuid("asset_id")
      .notNull()
      .references(() => imageAssets.id),
    status: paymentProofStatus("status").default("UPLOADED").notNull(),
    note: text("note"),
    uploadedByUserId: uuid("uploaded_by_user_id")
      .notNull()
      .references(() => users.id),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    supersededAt: timestamp("superseded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("order_proof_revisions_asset_idx").on(table.assetId),
    index("order_proof_revisions_order_idx").on(table.orderId, table.createdAt),
  ],
);

export const orderPaymentProofReviews = pgTable(
  "order_payment_proof_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    proofRevisionId: uuid("proof_revision_id")
      .notNull()
      .references(() => orderPaymentProofRevisions.id),
    reviewedByUserId: uuid("reviewed_by_user_id")
      .notNull()
      .references(() => users.id),
    result: paymentProofReviewResult("result").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("order_proof_reviews_revision_idx").on(table.proofRevisionId),
    index("order_proof_reviews_order_idx").on(table.orderId, table.createdAt),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id),
    variantId: uuid("variant_id").references(() => productVariants.id),
    productName: varchar("product_name", { length: 160 }).notNull(),
    variantName: varchar("variant_name", { length: 120 }),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (table) => [
    index("order_items_order_idx").on(table.orderId),
    index("order_items_product_idx").on(table.productId),
  ],
);

export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
