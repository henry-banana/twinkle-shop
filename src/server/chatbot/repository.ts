import { desc, eq, sql } from "drizzle-orm";
import type { PgliteAppDatabase } from "@/db/client";
import { chatbotKnowledge, chatbotQueries } from "@/db/schema";
export class ChatbotRepository {
  constructor(private readonly db: PgliteAppDatabase) {}
  listActiveCandidates(question: string) {
    return this.db
      .select()
      .from(chatbotKnowledge)
      .where(eq(chatbotKnowledge.isActive, true))
      .orderBy(
        desc(
          sql`greatest(similarity(${chatbotKnowledge.normalizedQuestion}, ${question}), similarity(${chatbotKnowledge.alternatives}::text, ${question}))`,
        ),
        desc(chatbotKnowledge.priority),
      )
      .limit(20);
  }
  listAdmin() {
    return this.db
      .select()
      .from(chatbotKnowledge)
      .orderBy(desc(chatbotKnowledge.updatedAt))
      .limit(100);
  }
  async log(value: typeof chatbotQueries.$inferInsert) {
    await this.db.insert(chatbotQueries).values(value);
  }
}
