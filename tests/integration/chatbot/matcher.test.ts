import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { seedChatbot } from "@/db/seed/chatbot";
import { chatbotQueries } from "@/db/schema";
import { ChatbotMatcher } from "@/server/chatbot/matcher";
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
  it("returns the configured fallback", async () => {
    const result = await new ChatbotMatcher(db).query({
      question: "một câu hoàn toàn không liên quan",
      sessionId: crypto.randomUUID(),
    });
    expect(result.result).toBe("FALLBACK");
  });
});
