import type { PgliteAppDatabase } from "@/db/client";
import { normalizeQuestion } from "./normalize";
import { ChatbotRepository } from "./repository";
import { scoreKnowledge, trigramSimilarity } from "./score";
import { SettingsService } from "@/server/settings/service";
import { recordAnalyticsEvent } from "@/server/analytics/writer";
import type { PublicUser } from "@/server/auth/user-repository";
import { AuthError } from "@/server/auth/service";

function timeoutAfter<T>(promise: Promise<T>, timeoutMs: number) {
  let timeout: ReturnType<typeof setTimeout>;
  const expired = new Promise<never>((_, reject) => {
    timeout = setTimeout(
      () =>
        reject(
          new AuthError(
            "CHATBOT_TIMEOUT",
            "Trợ lý đang phản hồi chậm. Vui lòng thử lại.",
            503,
          ),
        ),
      timeoutMs,
    );
  });
  return Promise.race([promise, expired]).finally(() => clearTimeout(timeout));
}

async function waitBriefly(promise: Promise<unknown>) {
  await Promise.race([
    promise,
    new Promise((resolve) => setTimeout(resolve, 100)),
  ]);
}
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
    const settings = await new SettingsService(this.db).getChatbotSettings();
    const candidates = await timeoutAfter(
      repository.listActiveCandidates(normalized.unaccented),
      settings.timeoutMs,
    );
    const ranked = candidates
      .map((entry) => {
        const canonicalSimilarity = trigramSimilarity(
          normalized.unaccented,
          entry.normalizedQuestion,
        );
        const alternativeSimilarity = Math.max(
          0,
          ...entry.normalizedAlternatives.map((alternative) =>
            trigramSimilarity(normalized.unaccented, alternative),
          ),
        );
        return {
          entry,
          ...scoreKnowledge(normalized.unaccented, entry, {
            canonical: canonicalSimilarity,
            alternative: alternativeSimilarity,
          }),
        };
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          b.entry.priority - a.entry.priority ||
          b.components.canonical - a.components.canonical ||
          a.entry.id.localeCompare(b.entry.id),
      );
    const best = ranked[0];
    const matched = best && best.score >= settings.matchThreshold;
    const result = {
      answer: matched ? best.entry.answer : settings.fallbackResponse,
      result: matched ? ("MATCHED" as const) : ("FALLBACK" as const),
      knowledgeId: matched ? best.entry.id : null,
      score: matched ? best.score : null,
      relatedProductIds: matched
        ? await repository.listActiveRelatedProductIds(
            best.entry.relatedProductIds,
          )
        : [],
    };
    const queryId = crypto.randomUUID();
    const queryWrite = repository
      .log({
        id: queryId,
        sessionId: input.sessionId,
        userId: input.user?.id,
        originalQuestion: normalized.original,
        normalizedQuestion: normalized.normalized,
        matchedKnowledgeId: result.knowledgeId,
        score: result.score,
        result: result.result,
      })
      .catch(async (error: unknown) => {
        console.warn(
          "Chatbot query persistence unavailable",
          error instanceof Error ? error.message : "unknown",
        );
        await recordAnalyticsEvent(this.db, {
          eventName: "chatbot_query_persistence_failed",
          userId: input.user?.id,
          sessionId: input.sessionId,
          metadata: { queryId },
        });
      });
    const analyticsWrite = recordAnalyticsEvent(this.db, {
      eventName: matched ? "chatbot_matched" : "chatbot_fallback",
      userId: input.user?.id,
      sessionId: input.sessionId,
      metadata: matched ? { queryId, knowledgeId: best.entry.id } : { queryId },
    });
    await Promise.all([waitBriefly(queryWrite), waitBriefly(analyticsWrite)]);
    return result;
  }
}
