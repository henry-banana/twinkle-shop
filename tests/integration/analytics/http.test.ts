import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { analyticsEvents, productCategories, products } from "@/db/schema";
import { handleBrowserAnalyticsRequest } from "@/server/analytics/http";

describe("browser analytics HTTP boundary", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;

  beforeEach(async () => {
    const test = await createTestDatabase();
    db = test.db;
    close = test.close;
  });
  afterEach(async () => close());

  it("derives session and path server-side and validates active product identity", async () => {
    const [category] = await db
      .insert(productCategories)
      .values({ name: "HTTP", slug: "http-analytics" })
      .returning();
    const [product] = await db
      .insert(products)
      .values({
        categoryId: category.id,
        name: "HTTP product",
        slug: "http-product",
        description: "HTTP",
        basePrice: 10_000,
      })
      .returning();
    const attackerSession = crypto.randomUUID();
    const response = await handleBrowserAnalyticsRequest(
      new Request("http://localhost/api/analytics/events", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          referer: "http://localhost/products/http-product?ignored=true",
        },
        body: JSON.stringify({
          eventId: crypto.randomUUID(),
          eventName: "product_view",
          sessionId: attackerSession,
          path: "/admin/forged",
          productId: product.id,
          metadata: { arbitrary: "drop me" },
        }),
      }),
      db,
    );
    const [event] = await db.select().from(analyticsEvents);

    expect(response.status).toBe(201);
    expect(response.headers.get("set-cookie")).toContain(
      "twinkle_analytics_session=",
    );
    expect(event.sessionId).not.toBe(attackerSession);
    expect(event.path).toBe("/products/http-product");
    expect(event.productId).toBe(product.id);
    expect(event.metadata).toEqual({});
  });

  it("rejects an inactive product reference without recording an event", async () => {
    const [category] = await db
      .insert(productCategories)
      .values({ name: "Inactive", slug: "inactive-analytics" })
      .returning();
    const [product] = await db
      .insert(products)
      .values({
        categoryId: category.id,
        name: "Inactive product",
        slug: "inactive-product",
        description: "Inactive",
        basePrice: 10_000,
        isActive: false,
      })
      .returning();

    const response = await handleBrowserAnalyticsRequest(
      new Request("http://localhost/api/analytics/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          eventId: crypto.randomUUID(),
          eventName: "product_view",
          productId: product.id,
        }),
      }),
      db,
    );

    expect(response.status).toBe(422);
    expect(await db.select().from(analyticsEvents)).toHaveLength(0);
  });
});
