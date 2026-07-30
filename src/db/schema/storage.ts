import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./auth";

export const assetKind = pgEnum("asset_kind", [
  "PRODUCT_IMAGE",
  "PAYMENT_PROOF",
]);
export const imageAssets = pgTable(
  "image_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: assetKind("kind").notNull(),
    provider: varchar("provider", { length: 30 }).notNull(),
    storageKey: text("storage_key").notNull().unique(),
    storedName: varchar("stored_name", { length: 255 }).notNull(),
    originalName: varchar("original_name", { length: 255 }).notNull(),
    mimeType: varchar("mime_type", { length: 80 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    isPublic: boolean("is_public").default(false).notNull(),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("image_assets_kind_idx").on(table.kind)],
);

export type ImageAsset = typeof imageAssets.$inferSelect;
