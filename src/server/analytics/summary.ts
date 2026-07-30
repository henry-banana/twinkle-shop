import { and, asc, count, desc, eq, gte } from "drizzle-orm";
import type { PgliteAppDatabase } from "@/db/client";
import { analyticsEvents, chatbotQueries, products } from "@/db/schema";
import { AuthError } from "@/server/auth/service";

export async function getAnalyticsSummary(db: PgliteAppDatabase, days = 30) {
  if (!Number.isInteger(days) || days < 1 || days > 366)
    throw new AuthError(
      "ANALYTICS_RANGE_INVALID",
      "Khoảng phân tích phải từ 1 đến 366 ngày.",
      400,
    );
  const since = new Date(Date.now() - days * 86_400_000);
  const grouped = await db
    .select({ eventName: analyticsEvents.eventName, total: count() })
    .from(analyticsEvents)
    .where(gte(analyticsEvents.createdAt, since))
    .groupBy(analyticsEvents.eventName)
    .orderBy(desc(count()));
  const rankedProducts = (eventName: "product_view" | "add_to_cart") =>
    db
      .select({
        productId: products.id,
        name: products.name,
        total: count(),
      })
      .from(analyticsEvents)
      .innerJoin(products, eq(analyticsEvents.productId, products.id))
      .where(
        and(
          gte(analyticsEvents.createdAt, since),
          eq(analyticsEvents.eventName, eventName),
        ),
      )
      .groupBy(products.id, products.name)
      .orderBy(desc(count()), asc(products.name), asc(products.id))
      .limit(20);
  const [mostViewedProducts, mostAddedProducts, frequentFallbackQuestions] =
    await Promise.all([
      rankedProducts("product_view"),
      rankedProducts("add_to_cart"),
      db
        .select({
          question: chatbotQueries.normalizedQuestion,
          total: count(),
        })
        .from(chatbotQueries)
        .where(
          and(
            gte(chatbotQueries.createdAt, since),
            eq(chatbotQueries.result, "FALLBACK"),
          ),
        )
        .groupBy(chatbotQueries.normalizedQuestion)
        .orderBy(desc(count()), asc(chatbotQueries.normalizedQuestion))
        .limit(20),
    ]);
  const counts = Object.fromEntries(
    grouped.map((row) => [row.eventName, row.total]),
  );
  return {
    since,
    counts,
    mostViewedProducts,
    mostAddedProducts,
    frequentFallbackQuestions,
    queryDataStatus:
      (counts.chatbot_query_persistence_failed ?? 0) > 0
        ? ("DEGRADED" as const)
        : ("AVAILABLE" as const),
  };
}
