import type { PgliteAppDatabase } from "@/db/client";
import { normalizeQuestion } from "./normalize";
import { ChatbotRepository } from "./repository";
import { scoreKnowledge } from "./score";
import { SettingsService } from "@/server/settings/service";
import { recordAnalyticsEvent } from "@/server/analytics/writer";
import type { PublicUser } from "@/server/auth/user-repository";
export class ChatbotMatcher {
  constructor(private readonly db: PgliteAppDatabase) {}
  async query(input: {
    question: string;
    sessionId: string;
    user?: PublicUser;
  }) {
    if (!input.question.trim() || input.question.length > 500)
      throw new Error("Câu hỏi phải từ 1 đến 500 ký tự.");
    if (!/^[0-9a-f-]{36}$/i.test(input.sessionId))
      throw new Error("Phiên trò chuyện không hợp lệ.");
    const repository = new ChatbotRepository(this.db);
    const normalized = normalizeQuestion(input.question);
    const [settings, candidates] = await Promise.all([
      new SettingsService(this.db).getChatbotSettings(),
      repository.listActiveCandidates(normalized.unaccented),
    ]);
    const ranked = candidates
      .map((entry) => ({ entry, ...scoreKnowledge(input.question, entry) }))
      .sort((a, b) => b.score - a.score);
    const best = ranked[0];
    const matched = best && best.score >= settings.matchThreshold;
    const result = {
      answer: matched ? best.entry.answer : settings.fallbackResponse,
      result: matched ? ("MATCHED" as const) : ("FALLBACK" as const),
      knowledgeId: matched ? best.entry.id : null,
      score: matched ? best.score : null,
    };
    await repository.log({
      sessionId: input.sessionId,
      userId: input.user?.id,
      originalQuestion: normalized.original,
      normalizedQuestion: normalized.normalized,
      matchedKnowledgeId: result.knowledgeId,
      score: result.score,
      result: result.result,
    });
    await recordAnalyticsEvent(this.db, {
      eventName: matched ? "chatbot_matched" : "chatbot_fallback",
      userId: input.user?.id,
      sessionId: input.sessionId,
      metadata: matched
        ? { knowledgeId: best.entry.id }
        : { normalizedQuestion: normalized.normalized },
    });
    return result;
  }
}
