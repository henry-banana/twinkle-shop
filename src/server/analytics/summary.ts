import { and, count, desc, eq, gte } from "drizzle-orm";
import type { PgliteAppDatabase } from "@/db/client";
import { analyticsEvents } from "@/db/schema";

export async function getAnalyticsSummary(db: PgliteAppDatabase, days = 30) {
  const since = new Date(
    Date.now() - Math.min(Math.max(days, 1), 366) * 86_400_000,
  );
  const grouped = await db
    .select({ eventName: analyticsEvents.eventName, total: count() })
    .from(analyticsEvents)
    .where(gte(analyticsEvents.createdAt, since))
    .groupBy(analyticsEvents.eventName)
    .orderBy(desc(count()));
  const products = await db
    .select({ productId: analyticsEvents.productId, total: count() })
    .from(analyticsEvents)
    .where(
      and(
        gte(analyticsEvents.createdAt, since),
        eq(analyticsEvents.eventName, "add_to_cart"),
      ),
    )
    .groupBy(analyticsEvents.productId)
    .orderBy(desc(count()))
    .limit(10);
  return {
    since,
    counts: Object.fromEntries(
      grouped.map((row) => [row.eventName, row.total]),
    ),
    topAddedProducts: products,
  };
}
