import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
export const chatbotResult = pgEnum("chatbot_result", ["MATCHED", "FALLBACK"]);
export const chatbotKnowledge = pgTable(
  "chatbot_knowledge",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    intentKey: varchar("intent_key", { length: 120 }).notNull(),
    canonicalQuestion: text("canonical_question").notNull(),
    normalizedQuestion: text("normalized_question").notNull(),
    alternatives: jsonb("alternatives").$type<string[]>().default([]).notNull(),
    normalizedAlternatives: jsonb("normalized_alternatives")
      .$type<string[]>()
      .default([])
      .notNull(),
    keywords: jsonb("keywords").$type<string[]>().default([]).notNull(),
    answer: text("answer").notNull(),
    category: varchar("category", { length: 120 }).notNull(),
    relatedProductIds: jsonb("related_product_ids")
      .$type<string[]>()
      .default([])
      .notNull(),
    priority: integer("priority").default(0).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("chatbot_knowledge_intent_idx").on(table.intentKey),
    index("chatbot_knowledge_active_idx").on(table.isActive),
  ],
);
export const chatbotQueries = pgTable(
  "chatbot_queries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id").notNull(),
    userId: uuid("user_id").references(() => users.id),
    originalQuestion: text("original_question").notNull(),
    normalizedQuestion: text("normalized_question").notNull(),
    matchedKnowledgeId: uuid("matched_knowledge_id").references(
      () => chatbotKnowledge.id,
    ),
    score: real("score"),
    result: chatbotResult("result").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("chatbot_queries_result_created_idx").on(
      table.result,
      table.createdAt,
    ),
  ],
);

export const chatbotImportPreviews = pgTable(
  "chatbot_import_previews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rows: jsonb("rows").$type<unknown[]>().notNull(),
    errors: jsonb("errors")
      .$type<Array<{ row: number; message: string }>>()
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("chatbot_import_previews_expiry_idx").on(table.expiresAt)],
);
