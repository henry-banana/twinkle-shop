import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { seedChatbot } from "@/db/seed/chatbot";
import {
  chatbotKnowledge,
  chatbotQueries,
  productCategories,
  products,
  siteSettings,
} from "@/db/schema";
import { ChatbotMatcher } from "@/server/chatbot/matcher";
import { ChatbotRepository } from "@/server/chatbot/repository";
import { vi } from "vitest";
describe("ChatbotMatcher", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;
  beforeEach(async () => {
    const test = await createTestDatabase();
    db = test.db;
    close = test.close;
    await seedChatbot(db);
  });
  afterEach(async () => close());
  it("returns an approved strong match and logs it", async () => {
    const result = await new ChatbotMatcher(db).query({
      question: "phí ship bao nhiêu",
      sessionId: crypto.randomUUID(),
    });
    expect(result.result).toBe("MATCHED");
    expect(result.answer).toMatch(/phí nội thành/i);
    expect(await db.select().from(chatbotQueries)).toHaveLength(1);
  });
  it("welcomes a customer who sends a short greeting", async () => {
    const result = await new ChatbotMatcher(db).query({
      question: "hi",
      sessionId: crypto.randomUUID(),
    });
    expect(result.result).toBe("MATCHED");
    expect(result.answer).toMatch(/chào mừng.*Twinkle Heart/i);
  });
  it("returns the configured fallback", async () => {
    const result = await new ChatbotMatcher(db).query({
      question: "một câu hoàn toàn không liên quan",
      sessionId: crypto.randomUUID(),
    });
    expect(result.result).toBe("FALLBACK");
  });
  it("scores every active entry instead of applying an inexact shortlist", async () => {
    await db.delete(chatbotKnowledge);
    await db.insert(chatbotKnowledge).values(
      Array.from({ length: 25 }, (_, index) => ({
        intentKey: `entry-${index}`,
        canonicalQuestion: `Câu hỏi số ${index}`,
        normalizedQuestion: `cau hoi so ${index}`,
        alternatives: [],
        keywords: [],
        answer: `Câu trả lời ${index}`,
        category: "test",
      })),
    );

    const candidates = await new ChatbotRepository(db).listActiveCandidates(
      "cau hoi",
    );
    expect(candidates).toHaveLength(25);
  });
  it("paginates the admin knowledge list at 20 entries by default", async () => {
    await db.delete(chatbotQueries);
    await db.delete(chatbotKnowledge);
    await db.insert(chatbotKnowledge).values(
      Array.from({ length: 25 }, (_, index) => ({
        intentKey: `admin-page-${index}`,
        canonicalQuestion: `Admin ${index}`,
        normalizedQuestion: `admin ${index}`,
        alternatives: [],
        normalizedAlternatives: [],
        keywords: [],
        answer: `Answer ${index}`,
        category: "admin",
      })),
    );
    const repository = new ChatbotRepository(db);
    expect(await repository.listAdmin()).toHaveLength(20);
    expect(await repository.listAdmin({ page: 2 })).toHaveLength(5);
  });
  it("uses immutable ID ascending as the final stable tie-break", async () => {
    await db.delete(chatbotQueries);
    await db.delete(chatbotKnowledge);
    await db.insert(chatbotKnowledge).values([
      {
        id: "00000000-0000-4000-8000-000000000002",
        intentKey: "tie-higher-id",
        canonicalQuestion: "Câu giống nhau",
        normalizedQuestion: "cau giong nhau",
        alternatives: [],
        keywords: [],
        answer: "ID cao",
        category: "test",
        priority: 100,
      },
      {
        id: "00000000-0000-4000-8000-000000000001",
        intentKey: "tie-lower-id",
        canonicalQuestion: "Câu giống nhau",
        normalizedQuestion: "cau giong nhau",
        alternatives: [],
        keywords: [],
        answer: "ID thấp",
        category: "test",
        priority: 100,
      },
    ]);

    const result = await new ChatbotMatcher(db).query({
      question: "Câu giống nhau",
      sessionId: crypto.randomUUID(),
    });
    expect(result.knowledgeId).toBe("00000000-0000-4000-8000-000000000001");
  });
  it("still delivers an approved answer when query persistence fails", async () => {
    vi.spyOn(ChatbotRepository.prototype, "log").mockRejectedValueOnce(
      new Error("database unavailable"),
    );

    await expect(
      new ChatbotMatcher(db).query({
        question: "phí ship bao nhiêu",
        sessionId: crypto.randomUUID(),
      }),
    ).resolves.toMatchObject({ result: "MATCHED" });
  });
  it("returns a retryable technical error at the configured timeout", async () => {
    await db.insert(siteSettings).values({
      key: "chatbot_timeout_ms",
      value: 500,
    });
    vi.spyOn(
      ChatbotRepository.prototype,
      "listActiveCandidates",
    ).mockReturnValueOnce(
      new Promise(() => undefined) as ReturnType<
        ChatbotRepository["listActiveCandidates"]
      >,
    );

    const query = new ChatbotMatcher(db).query({
      question: "phí ship bao nhiêu",
      sessionId: crypto.randomUUID(),
    });
    await expect(
      Promise.race([
        query,
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("matcher did not time out")), 700),
        ),
      ]),
    ).rejects.toMatchObject({ code: "CHATBOT_TIMEOUT", status: 503 });
  });
  it("offers only explicitly related products that are still active", async () => {
    await db.delete(chatbotQueries);
    await db.delete(chatbotKnowledge);
    const [category] = await db
      .insert(productCategories)
      .values({ name: "Chat products", slug: `chat-${crypto.randomUUID()}` })
      .returning();
    const [active, inactive] = await db
      .insert(products)
      .values([
        {
          categoryId: category.id,
          name: "Active",
          slug: `active-${crypto.randomUUID()}`,
          description: "Active",
          basePrice: 10_000,
        },
        {
          categoryId: category.id,
          name: "Inactive",
          slug: `inactive-${crypto.randomUUID()}`,
          description: "Inactive",
          basePrice: 10_000,
          isActive: false,
        },
      ])
      .returning();
    await db.insert(chatbotKnowledge).values({
      intentKey: "related-products",
      canonicalQuestion: "Sản phẩm liên quan",
      normalizedQuestion: "san pham lien quan",
      alternatives: [],
      normalizedAlternatives: [],
      keywords: [],
      answer: "Bạn xem sản phẩm này nhé.",
      category: "test",
      priority: 100,
      relatedProductIds: [active.id, inactive.id],
    });

    const result = await new ChatbotMatcher(db).query({
      question: "Sản phẩm liên quan",
      sessionId: crypto.randomUUID(),
    });
    expect(result.relatedProductIds).toEqual([active.id]);
  });
});
