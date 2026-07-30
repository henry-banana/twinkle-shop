import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import {
  analyticsEvents,
  chatbotQueries,
  productCategories,
  products,
} from "@/db/schema";
import { getAnalyticsSummary } from "@/server/analytics/summary";

describe("analytics summary", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;

  beforeEach(async () => {
    const test = await createTestDatabase();
    db = test.db;
    close = test.close;
  });
  afterEach(async () => close());

  it("returns every required count and bounded ranked list", async () => {
    const [category] = await db
      .insert(productCategories)
      .values({ name: "Analytics", slug: "analytics" })
      .returning();
    const [product] = await db
      .insert(products)
      .values({
        categoryId: category.id,
        name: "Nơ len",
        slug: "analytics-bow",
        description: "Nơ",
        basePrice: 39_000,
      })
      .returning();
    await db
      .insert(analyticsEvents)
      .values([
        { eventName: "product_view", productId: product.id },
        { eventName: "product_view", productId: product.id },
        { eventName: "add_to_cart", productId: product.id },
        { eventName: "checkout_started" },
        { eventName: "order_created" },
        { eventName: "chatbot_matched" },
        { eventName: "chatbot_fallback" },
        { eventName: "chatbot_query_persistence_failed" },
      ]);
    await db.insert(chatbotQueries).values([
      {
        sessionId: crypto.randomUUID(),
        originalQuestion: "Có freeship không?",
        normalizedQuestion: "co freeship khong",
        result: "FALLBACK",
      },
      {
        sessionId: crypto.randomUUID(),
        originalQuestion: "Co freeship khong",
        normalizedQuestion: "co freeship khong",
        result: "FALLBACK",
      },
    ]);

    const summary = await getAnalyticsSummary(db, 30);
    expect(summary.counts).toMatchObject({
      product_view: 2,
      add_to_cart: 1,
      checkout_started: 1,
      order_created: 1,
      chatbot_matched: 1,
      chatbot_fallback: 1,
    });
    expect(summary.mostViewedProducts[0]).toMatchObject({
      productId: product.id,
      name: "Nơ len",
      total: 2,
    });
    expect(summary.mostAddedProducts[0]).toMatchObject({
      productId: product.id,
      total: 1,
    });
    expect(summary.frequentFallbackQuestions[0]).toMatchObject({
      question: "co freeship khong",
      total: 2,
    });
    expect(summary.queryDataStatus).toBe("DEGRADED");
  });

  it("rejects a range above 366 days instead of silently clamping it", async () => {
    await expect(getAnalyticsSummary(db, 367)).rejects.toMatchObject({
      code: "ANALYTICS_RANGE_INVALID",
      status: 400,
    });
  });
});
