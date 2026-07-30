import { index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "./auth";
import { products, productVariants } from "./catalog";
import { imageAssets } from "./storage";

export const deliveryMethod = pgEnum("delivery_method", ["PICKUP", "INNER_CITY", "OUTER_CITY"]);
export const paymentMethod = pgEnum("payment_method", ["COD", "BANK_TRANSFER"]);
export const orderStatus = pgEnum("order_status", ["NEW", "CONFIRMED", "PROCESSING", "SHIPPING", "COMPLETED", "CANCELLED"]);

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 30 }).notNull().unique(),
  userId: uuid("user_id").notNull().references(() => users.id),
  idempotencyKey: uuid("idempotency_key").notNull(),
  recipientName: varchar("recipient_name", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  address: text("address"),
  deliveryMethod: deliveryMethod("delivery_method").notNull(),
  paymentMethod: paymentMethod("payment_method").notNull(),
  paymentProofAssetId: uuid("payment_proof_asset_id").references(() => imageAssets.id),
  status: orderStatus("status").default("NEW").notNull(),
  subtotal: integer("subtotal").notNull(),
  deliveryFee: integer("delivery_fee").notNull(),
  total: integer("total").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("orders_user_idempotency_idx").on(table.userId, table.idempotencyKey), index("orders_user_created_idx").on(table.userId, table.createdAt), index("orders_status_created_idx").on(table.status, table.createdAt)]);

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id),
  variantId: uuid("variant_id").references(() => productVariants.id),
  productName: varchar("product_name", { length: 160 }).notNull(),
  variantName: varchar("variant_name", { length: 120 }),
  unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull(),
  lineTotal: integer("line_total").notNull(),
}, (table) => [index("order_items_order_idx").on(table.orderId), index("order_items_product_idx").on(table.productId)]);

export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
