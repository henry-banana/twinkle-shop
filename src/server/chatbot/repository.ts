import { asc, desc, eq } from "drizzle-orm";
import type { PgliteAppDatabase } from "@/db/client";
import {
  chatbotKnowledge,
  chatbotQueries,
  productCategories,
  products,
} from "@/db/schema";
import { and, inArray } from "drizzle-orm";

type Candidate = typeof chatbotKnowledge.$inferSelect & {
  canonicalSimilarity: number;
  alternativeSimilarity: number;
};
const candidateCache = new WeakMap<
  object,
  { expiresAt: number; promise: Promise<Candidate[]> }
>();

export function invalidateChatbotKnowledgeCache(db: PgliteAppDatabase) {
  candidateCache.delete(db);
}

export class ChatbotRepository {
  constructor(private readonly db: PgliteAppDatabase) {}
  listActiveCandidates(_question: string) {
    void _question;
    const cached = candidateCache.get(this.db);
    if (cached && cached.expiresAt > Date.now()) return cached.promise;
    const promise = this.db
      .select({
        id: chatbotKnowledge.id,
        intentKey: chatbotKnowledge.intentKey,
        canonicalQuestion: chatbotKnowledge.canonicalQuestion,
        normalizedQuestion: chatbotKnowledge.normalizedQuestion,
        alternatives: chatbotKnowledge.alternatives,
        normalizedAlternatives: chatbotKnowledge.normalizedAlternatives,
        keywords: chatbotKnowledge.keywords,
        answer: chatbotKnowledge.answer,
        category: chatbotKnowledge.category,
        relatedProductIds: chatbotKnowledge.relatedProductIds,
        priority: chatbotKnowledge.priority,
        isActive: chatbotKnowledge.isActive,
        createdAt: chatbotKnowledge.createdAt,
        updatedAt: chatbotKnowledge.updatedAt,
      })
      .from(chatbotKnowledge)
      .where(eq(chatbotKnowledge.isActive, true))
      .orderBy(asc(chatbotKnowledge.id))
      .limit(5_000)
      .then((rows) =>
        rows.map((row) => ({
          ...row,
          canonicalSimilarity: 0,
          alternativeSimilarity: 0,
        })),
      );
    candidateCache.set(this.db, {
      expiresAt: Date.now() + 2_000,
      promise,
    });
    promise.catch(() => candidateCache.delete(this.db));
    return promise;
  }
  listAdmin(filters: { page?: number; pageSize?: number } = {}) {
    const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
    const page = Math.max(filters.page ?? 1, 1);
    return this.db
      .select()
      .from(chatbotKnowledge)
      .orderBy(desc(chatbotKnowledge.updatedAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);
  }
  async log(value: typeof chatbotQueries.$inferInsert) {
    await this.db.insert(chatbotQueries).values(value);
  }
  async listActiveRelatedProductIds(ids: string[]) {
    if (!ids.length) return [];
    const rows = await this.db
      .select({ id: products.id })
      .from(products)
      .innerJoin(
        productCategories,
        eq(products.categoryId, productCategories.id),
      )
      .where(
        and(
          inArray(products.id, ids),
          eq(products.isActive, true),
          eq(productCategories.isActive, true),
        ),
      );
    const active = new Set(rows.map((row) => row.id));
    return ids.filter((id) => active.has(id));
  }
}
