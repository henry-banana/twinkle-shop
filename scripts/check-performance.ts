import { performance } from "node:perf_hooks";

import { chatbotKnowledge, productCategories, products } from "@/db/schema";
import { createTestDatabase } from "@/db/client";
import { ChatbotMatcher } from "@/server/chatbot/matcher";
import { ProductRepository } from "@/server/products/repository";

const CHATBOT_P95_BUDGET_MS = 1_000;
const PRODUCTS_P95_BUDGET_MS = 2_000;
const SAMPLE_SIZE = 10;

function percentile95(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.95) - 1] ?? 0;
}

async function timed<T>(operation: () => Promise<T>) {
  const startedAt = performance.now();
  await operation();
  return performance.now() - startedAt;
}

async function main() {
  const { db, close } = await createTestDatabase();
  try {
    for (let offset = 0; offset < 5_000; offset += 500) {
      await db.insert(chatbotKnowledge).values(
        Array.from({ length: 500 }, (_, index) => {
          const number = offset + index;
          return {
            intentKey: `performance-intent-${number}`,
            canonicalQuestion: `Câu hỏi hiệu năng ${number}`,
            normalizedQuestion: `cau hoi hieu nang ${number}`,
            alternatives: [`Hỏi thử ${number}`],
            normalizedAlternatives: [`hoi thu ${number}`],
            keywords: [`hieu nang ${number}`],
            answer: `Câu trả lời ${number}`,
            category: "performance",
          };
        }),
      );
    }

    const [category] = await db
      .insert(productCategories)
      .values({ name: "Hiệu năng", slug: "hieu-nang" })
      .returning();
    await db.insert(products).values(
      Array.from({ length: 24 }, (_, index) => ({
        categoryId: category.id,
        name: `Sản phẩm hiệu năng ${index}`,
        slug: `san-pham-hieu-nang-${index}`,
        description: "Dữ liệu kiểm tra hiệu năng.",
        basePrice: 100_000 + index,
      })),
    );

    const matcher = new ChatbotMatcher(db);
    await matcher.query({
      question: "Câu hỏi hiệu năng 4999",
      sessionId: crypto.randomUUID(),
    });
    const chatbotDurations = await Promise.all(
      Array.from({ length: SAMPLE_SIZE }, (_, index) =>
        timed(() =>
          matcher.query({
            question: `Câu hỏi hiệu năng ${4_990 + index}`,
            sessionId: crypto.randomUUID(),
          }),
        ),
      ),
    );

    const productRepository = new ProductRepository(db);
    await productRepository.listPublicProducts();
    const productDurations = await Promise.all(
      Array.from({ length: SAMPLE_SIZE }, () =>
        timed(() => productRepository.listPublicProducts()),
      ),
    );

    const chatbotP95 = percentile95(chatbotDurations);
    const productsP95 = percentile95(productDurations);
    console.log(
      `Chatbot 5.000 intent / ${SAMPLE_SIZE} concurrent: p95=${chatbotP95.toFixed(1)}ms (budget ${CHATBOT_P95_BUDGET_MS}ms)`,
    );
    console.log(
      `Product listing / ${SAMPLE_SIZE} concurrent: p95=${productsP95.toFixed(1)}ms (budget ${PRODUCTS_P95_BUDGET_MS}ms)`,
    );
    if (chatbotP95 > CHATBOT_P95_BUDGET_MS)
      throw new Error("Chatbot performance budget exceeded.");
    if (productsP95 > PRODUCTS_P95_BUDGET_MS)
      throw new Error("Product listing performance budget exceeded.");
  } finally {
    await close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
