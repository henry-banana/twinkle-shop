import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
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
import { normalizeQuestion } from "@/server/chatbot/normalize";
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
  it("seeds at least one thousand unique customer phrasings idempotently", async () => {
    const before = await db.select().from(chatbotKnowledge);
    await new Promise((resolve) => setTimeout(resolve, 10));
    await seedChatbot(db);
    const rows = await db.select().from(chatbotKnowledge);
    const phrasings = rows.flatMap((entry) => [
      entry.canonicalQuestion,
      ...entry.alternatives,
    ]);
    const normalized = phrasings.map(
      (phrasing) => normalizeQuestion(phrasing).unaccented,
    );

    expect(rows.length).toBeGreaterThanOrEqual(35);
    expect(phrasings.length).toBeGreaterThanOrEqual(1_000);
    expect(new Set(normalized).size).toBe(normalized.length);
    expect(
      rows.map(({ id, intentKey, updatedAt }) => ({
        id,
        intentKey,
        updatedAt: updatedAt.toISOString(),
      })),
    ).toEqual(
      before.map(({ id, intentKey, updatedAt }) => ({
        id,
        intentKey,
        updatedAt: updatedAt.toISOString(),
      })),
    );
    expect(
      normalized.filter((value) =>
        /shop oi shop|minh muon biet minh muon|cho minh hoi minh|(chu|nhe) vay a/.test(
          value,
        ),
      ),
    ).toEqual([]);
  });
  it("deactivates superseded legacy seed intents", async () => {
    await db.insert(chatbotKnowledge).values([
      {
        intentKey: "payment",
        canonicalQuestion: "Legacy payment",
        normalizedQuestion: "legacy payment",
        answer: "Legacy",
        category: "legacy",
      },
      {
        intentKey: "made-to-order",
        canonicalQuestion: "Legacy custom",
        normalizedQuestion: "legacy custom",
        answer: "Legacy",
        category: "legacy",
      },
      {
        intentKey: "pickup",
        canonicalQuestion: "Legacy pickup",
        normalizedQuestion: "legacy pickup",
        answer: "Legacy",
        category: "legacy",
      },
    ]);

    await seedChatbot(db);
    const legacy = (await db.select().from(chatbotKnowledge)).filter((entry) =>
      ["payment", "made-to-order", "pickup"].includes(entry.intentKey),
    );
    expect(legacy).toHaveLength(3);
    expect(legacy.every((entry) => !entry.isActive)).toBe(true);
  });
  it("rolls back legacy deactivation and partial inserts when seeding fails", async () => {
    await db.delete(chatbotQueries);
    await db.delete(chatbotKnowledge);
    await db.insert(chatbotKnowledge).values({
      intentKey: "payment",
      canonicalQuestion: "Legacy payment",
      normalizedQuestion: "legacy payment",
      answer: "Legacy",
      category: "legacy",
    });
    await db.execute(
      sql`alter table chatbot_knowledge add constraint reject_shipping_time check (intent_key <> 'shipping-time')`,
    );

    await expect(seedChatbot(db)).rejects.toThrow();
    const rows = await db.select().from(chatbotKnowledge);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ intentKey: "payment", isActive: true });
  });
  it("matches a natural COD question through a meaningful keyword phrase", async () => {
    const result = await new ChatbotMatcher(db).query({
      question: "bên shop có thu tiền lúc giao tới nhà không",
      sessionId: crypto.randomUUID(),
    });

    expect(result.result).toBe("MATCHED");
    expect(result.answer).toMatch(/COD|nhận hàng/i);
  });
  it("understands a short ordering question from its meaningful words", async () => {
    const result = await new ChatbotMatcher(db).query({
      question: "mua sao",
      sessionId: crypto.randomUUID(),
    });

    expect(result.result).toBe("MATCHED");
    expect(result.answer).toMatch(/chọn sản phẩm.*thêm vào giỏ.*thanh toán/i);
  });
  it.each([
    ["mua hàng", /chọn sản phẩm.*thêm vào giỏ.*thanh toán/i],
    ["đặt hàng", /chọn sản phẩm.*thêm vào giỏ.*thanh toán/i],
    ["muốn mua", /chọn sản phẩm.*thêm vào giỏ.*thanh toán/i],
    ["ship mấy ngày", /thời gian giao.*khu vực/i],
    ["ship nhiêu", /phí nội thành.*ngoại thành/i],
    ["giao tỉnh", /nội thành.*ngoại thành|ngoại thành.*tỉnh/i],
    ["chuyển khoản", /chọn chuyển khoản.*thông tin ngân hàng/i],
    ["đơn sao rồi", /Tài khoản.*Đơn hàng/i],
    ["đơn đâu", /Tài khoản.*Đơn hàng/i],
    ["xem đơn", /Tài khoản.*Đơn hàng/i],
    ["sửa đơn", /mã đơn.*nội dung cần đổi/i],
    ["đổi đơn", /mã đơn.*nội dung cần đổi/i],
    ["hủy", /khả năng hủy.*bắt đầu làm/i],
    ["hủy sao", /khả năng hủy.*bắt đầu làm/i],
    ["còn hàng", /Có sẵn.*Làm theo yêu cầu.*Tạm hết hàng/i],
    ["còn không", /Có sẵn.*Làm theo yêu cầu.*Tạm hết hàng/i],
    ["hết rồi", /lịch có hàng lại/i],
    ["mẫu riêng", /theo yêu cầu.*Liên hệ/i],
    ["làm riêng", /theo yêu cầu.*Liên hệ/i],
    ["custom", /theo yêu cầu.*Liên hệ/i],
    ["đổi màu", /màu len/i],
    ["size riêng", /kích thước.*từng mẫu/i],
    ["nhiêu tiền", /giá cơ bản/i],
    ["đổi trả", /chưa nên tự gửi hàng/i],
    ["liên hệ", /Liên hệ.*Nhắn qua Instagram/i],
    ["cần tài khoản", /cần tài khoản.*thanh toán/i],
    ["chất liệu", /chất liệu.*từng mẫu/i],
    ["giặt sao", /vệ sinh nhẹ.*phơi ngang/i],
  ])("matches unambiguous customer shorthand: %s", async (question, answer) => {
    const result = await new ChatbotMatcher(db).query({
      question,
      sessionId: crypto.randomUUID(),
    });

    expect(result.result).toBe("MATCHED");
    expect(result.answer).toMatch(answer);
  });
  it.each([
    ["ship", /giao|phí|vận chuyển/i],
    ["giao hàng", /giao|phí|vận chuyển/i],
    ["giao sao", /giao|phí|vận chuyển/i],
    ["ship sao", /giao|phí|vận chuyển/i],
    ["trả tiền", /thanh toán|COD|chuyển khoản/i],
    ["trả sao", /thanh toán|COD|chuyển khoản|đổi hoặc trả/i],
    ["thanh toán", /thanh toán|COD|chuyển khoản/i],
    ["bao lâu", /giao hàng|theo yêu cầu|hết hàng/i],
    ["bị lỗi", /bị lỗi|gặp lỗi/i],
  ])(
    "offers relevant choices for ambiguous shorthand: %s",
    async (question, relevantChoice) => {
      const result = await new ChatbotMatcher(db).query({
        question,
        sessionId: crypto.randomUUID(),
      });

      expect(result.result).toBe("FALLBACK");
      expect(result.answer).toMatch(/có thể mang vài ý|bạn muốn hỏi/i);
      expect(result.suggestions.length).toBeGreaterThanOrEqual(2);
      expect(
        result.suggestions.every((suggestion) =>
          relevantChoice.test(suggestion),
        ),
      ).toBe(true);
    },
  );
  it.each([
    "liên hệ hóa học",
    "xem đơn xin việc",
    "đổi màu màn hình máy tính",
    "đổi trả lời",
    "gia đình tôi",
    "mưa rồi",
    "không được khỏe",
    "bao lâu thì tốt nghiệp",
    "giá trị tình bạn",
  ])(
    "keeps unrelated phrases outside the shop domain: %s",
    async (question) => {
      const result = await new ChatbotMatcher(db).query({
        question,
        sessionId: crypto.randomUUID(),
      });

      expect(result.result).toBe("FALLBACK");
      expect(result.suggestions).toEqual([]);
    },
  );
  it("does not treat a coincidental purchase word as an ordering question", async () => {
    const result = await new ChatbotMatcher(db).query({
      question: "mua vui thôi",
      sessionId: crypto.randomUUID(),
    });

    expect(result.result).toBe("FALLBACK");
    expect(result.suggestions).toEqual([]);
    expect(result.answer).toMatch(/chưa tìm thấy câu trả lời phù hợp/i);
  });
  it("asks a useful follow-up when a short question is ambiguous", async () => {
    const result = await new ChatbotMatcher(db).query({
      question: "cái này làm gì",
      sessionId: crypto.randomUUID(),
    });

    expect(result.result).toBe("FALLBACK");
    expect(result.answer).toMatch(
      /bạn muốn hỏi.*cách mua.*công dụng.*làm riêng/i,
    );
    expect(result.suggestions).toEqual(
      expect.arrayContaining([
        "Mua hàng như thế nào?",
        "Sản phẩm dùng để làm gì?",
        "Shop có nhận làm theo yêu cầu không?",
      ]),
    );
  });
  it.each(["cái này làm gì", "dùng làm gì", "dùng sao"])(
    "uses the current product page to resolve shorthand: %s",
    async (question) => {
      const [category] = await db
        .insert(productCategories)
        .values({ name: "Nơ", slug: `bows-${crypto.randomUUID()}` })
        .returning();
      const [product] = await db
        .insert(products)
        .values({
          categoryId: category.id,
          name: "Nơ thử nghiệm",
          slug: "no-thu-nghiem",
          description: "Phụ kiện trang trí cho túi và balo.",
          basePrice: 35_000,
        })
        .returning();

      const result = await new ChatbotMatcher(db).query({
        question,
        pagePath: "/products/no-thu-nghiem",
        sessionId: crypto.randomUUID(),
      });

      expect(result).toMatchObject({
        result: "MATCHED",
        knowledgeId: null,
        relatedProductIds: [product.id],
      });
      expect(result.answer).toContain("Nơ thử nghiệm");
      expect(result.answer).toContain("Phụ kiện trang trí cho túi và balo.");
    },
  );
  it.each([
    [
      "bên mình ship về tỉnh xa được chứ",
      /nội thành.*ngoại thành|ngoại thành.*tỉnh/i,
    ],
    ["mình cần đổi số điện thoại của đơn mới", /mã đơn.*nội dung cần đổi/i],
    ["đồ này vệ sinh sao để khỏi xù", /vệ sinh nhẹ.*phơi ngang/i],
    ["mình muốn làm chiếc nơ lớn hơn", /kích thước.*từng mẫu/i],
    ["mua làm quà có kèm thiệp chứ", /gói quà.*lời nhắn/i],
    ["đơn quá hẹn mà mình vẫn chưa nhận được", /quá lịch dự kiến.*mã đơn/i],
    ["màu trên màn hình có lệch ngoài đời không", /màu có thể chênh nhẹ/i],
    ["mình đặt nhầm và không muốn mua nữa", /khả năng hủy.*bắt đầu làm/i],
  ])("matches varied wording: %s", async (question, answerPattern) => {
    const result = await new ChatbotMatcher(db).query({
      question,
      sessionId: crypto.randomUUID(),
    });

    expect(result.result).toBe("MATCHED");
    expect(result.answer).toMatch(answerPattern);
  });
  it("returns the configured fallback", async () => {
    const result = await new ChatbotMatcher(db).query({
      question: "một câu hoàn toàn không liên quan",
      sessionId: crypto.randomUUID(),
    });
    expect(result.result).toBe("FALLBACK");
    expect(result.suggestions).toEqual([]);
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
