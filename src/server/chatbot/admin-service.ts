import { eq } from "drizzle-orm";
import { z } from "zod";
import type { PgliteAppDatabase } from "@/db/client";
import { chatbotKnowledge, chatbotQueries } from "@/db/schema";
import { requireAdmin } from "@/server/auth/current-user";
import { AuthError } from "@/server/auth/service";
import type { PublicUser } from "@/server/auth/user-repository";
import { normalizeQuestion } from "./normalize";
import {
  ChatbotRepository,
  invalidateChatbotKnowledgeCache,
} from "./repository";
export const chatbotEntrySchema = z.object({
  intentKey: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .max(120),
  canonicalQuestion: z.string().trim().min(2).max(500),
  alternatives: z.array(z.string().trim().min(1).max(500)).max(30),
  keywords: z.array(z.string().trim().min(1).max(80)).max(30),
  answer: z.string().trim().min(2).max(2000),
  category: z.string().trim().min(1).max(120),
  relatedProductIds: z.array(z.string().uuid()).max(20).default([]),
  priority: z.number().int().min(0).max(100),
  isActive: z.boolean(),
});
export class ChatbotAdminService {
  constructor(private readonly db: PgliteAppDatabase) {}
  async list(
    actor: PublicUser | undefined,
    filters: { page?: number; pageSize?: number } = {},
  ) {
    requireAdmin(actor);
    return new ChatbotRepository(this.db).listAdmin(filters);
  }
  async create(actor: PublicUser | undefined, input: unknown) {
    requireAdmin(actor);
    const parsed = chatbotEntrySchema.safeParse(input);
    if (!parsed.success)
      throw new AuthError(
        "VALIDATION_ERROR",
        "Nội dung chatbot không hợp lệ.",
        400,
        parsed.error.flatten().fieldErrors,
      );
    try {
      const [entry] = await this.db
        .insert(chatbotKnowledge)
        .values({
          ...parsed.data,
          normalizedQuestion: normalizeQuestion(parsed.data.canonicalQuestion)
            .unaccented,
          normalizedAlternatives: parsed.data.alternatives.map(
            (value) => normalizeQuestion(value).unaccented,
          ),
        })
        .returning();
      invalidateChatbotKnowledgeCache(this.db);
      return entry;
    } catch {
      throw new AuthError("INTENT_EXISTS", "Intent key đã tồn tại.", 409);
    }
  }
  async update(actor: PublicUser | undefined, id: string, input: unknown) {
    requireAdmin(actor);
    const parsed = chatbotEntrySchema.safeParse(input);
    if (!parsed.success)
      throw new AuthError(
        "VALIDATION_ERROR",
        "Nội dung chatbot không hợp lệ.",
        400,
        parsed.error.flatten().fieldErrors,
      );
    const [entry] = await this.db
      .update(chatbotKnowledge)
      .set({
        ...parsed.data,
        normalizedQuestion: normalizeQuestion(parsed.data.canonicalQuestion)
          .unaccented,
        normalizedAlternatives: parsed.data.alternatives.map(
          (value) => normalizeQuestion(value).unaccented,
        ),
        updatedAt: new Date(),
      })
      .where(eq(chatbotKnowledge.id, id))
      .returning();
    if (!entry)
      throw new AuthError(
        "CHATBOT_ENTRY_NOT_FOUND",
        "Không tìm thấy nội dung.",
        404,
      );
    invalidateChatbotKnowledgeCache(this.db);
    return entry;
  }
  async remove(actor: PublicUser | undefined, id: string) {
    requireAdmin(actor);
    const referenced = await this.db
      .select({ id: chatbotQueries.id })
      .from(chatbotQueries)
      .where(eq(chatbotQueries.matchedKnowledgeId, id))
      .limit(1);
    if (referenced.length) {
      await this.db
        .update(chatbotKnowledge)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(chatbotKnowledge.id, id));
      invalidateChatbotKnowledgeCache(this.db);
      return { deactivated: true };
    }
    await this.db.delete(chatbotKnowledge).where(eq(chatbotKnowledge.id, id));
    invalidateChatbotKnowledgeCache(this.db);
    return { deleted: true };
  }
}
