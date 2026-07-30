import {
  index,
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id").unique(),
    eventName: varchar("event_name", { length: 60 }).notNull(),
    sessionId: uuid("session_id"),
    userId: uuid("user_id").references(() => users.id),
    path: varchar("path", { length: 500 }),
    productId: uuid("product_id"),
    orderId: uuid("order_id"),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("analytics_event_created_idx").on(table.eventName, table.createdAt),
    index("analytics_product_created_idx").on(table.productId, table.createdAt),
  ],
);
