import type { PgliteAppDatabase } from "@/db/client";
import { normalizeQuestion } from "./normalize";
import { ChatbotRepository } from "./repository";
import { scoreKnowledge, trigramSimilarity } from "./score";
import { SettingsService } from "@/server/settings/service";
import { recordAnalyticsEvent } from "@/server/analytics/writer";
import type { PublicUser } from "@/server/auth/user-repository";
import { AuthError } from "@/server/auth/service";
import { ProductRepository } from "@/server/products/repository";
import {
  hasShopDomainEvidence,
  isProductReferenceQuestion,
  signalCoverage,
} from "./signals";

const clarification = {
  answer: "Bạn muốn hỏi cách mua hàng, công dụng sản phẩm hay đặt làm riêng?",
  suggestions: [
    "Mua hàng như thế nào?",
    "Sản phẩm dùng để làm gì?",
    "Shop có nhận làm theo yêu cầu không?",
  ],
};

function productSlugFromPath(pagePath?: string) {
  const match = pagePath?.match(/^\/products\/([^/?#]+)\/?$/);
  if (!match) return undefined;
  try {
    const slug = decodeURIComponent(match[1]);
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : undefined;
  } catch {
    return undefined;
  }
}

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
    pagePath?: string;
  }) {
    if (!input.question.trim() || input.question.length > 500)
      throw new Error("Câu hỏi phải từ 1 đến 500 ký tự.");
    if (!/^[0-9a-f-]{36}$/i.test(input.sessionId))
      throw new Error("Phiên trò chuyện không hợp lệ.");
    const repository = new ChatbotRepository(this.db);
    const normalized = normalizeQuestion(input.question);
    const hasDomainEvidence = hasShopDomainEvidence(input.question);
    const settings = await new SettingsService(this.db).getChatbotSettings();
    let contextualProductId: string | undefined;
    let result:
      | {
          answer: string;
          result: "MATCHED" | "FALLBACK";
          knowledgeId: string | null;
          score: number | null;
          relatedProductIds: string[];
          suggestions: string[];
        }
      | undefined;

    if (isProductReferenceQuestion(normalized.unaccented)) {
      const slug = productSlugFromPath(input.pagePath);
      const product = slug
        ? await timeoutAfter(
            new ProductRepository(this.db).getPublicProductBySlug(slug),
            settings.timeoutMs,
          )
        : undefined;
      if (product) {
        contextualProductId = product.id;
        result = {
          answer: `Đây là ${product.name}. ${product.description}`,
          result: "MATCHED",
          knowledgeId: null,
          score: 1,
          relatedProductIds: [product.id],
          suggestions: [],
        };
      } else {
        result = {
          ...clarification,
          result: "FALLBACK",
          knowledgeId: null,
          score: null,
          relatedProductIds: [],
        };
      }
    }

    if (!result) {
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
          const semantic = signalCoverage(normalized.unaccented, [
            entry.canonicalQuestion,
            ...entry.alternatives,
            ...entry.keywords,
          ]);
          return {
            entry,
            ...scoreKnowledge(normalized.unaccented, entry, {
              canonical: canonicalSimilarity,
              alternative: alternativeSimilarity,
              semantic,
            }),
          };
        })
        .sort(
          (a, b) =>
            b.score - a.score ||
            b.components.semantic - a.components.semantic ||
            b.components.baseScore - a.components.baseScore ||
            b.entry.priority - a.entry.priority ||
            b.components.canonical - a.components.canonical ||
            a.entry.id.localeCompare(b.entry.id),
        );
      const best = ranked[0];
      const runnerUp = ranked[1];
      const semanticOnly =
        best &&
        best.components.semantic >= 0.75 &&
        best.components.baseScore < settings.matchThreshold;
      const semanticMargin =
        (best?.components.semantic ?? 0) - (runnerUp?.components.semantic ?? 0);
      const matched =
        Boolean(best && best.score >= settings.matchThreshold) &&
        (!semanticOnly || (hasDomainEvidence && semanticMargin >= 0.1));
      const clarificationSuggestions = matched
        ? []
        : [
            ...new Set(
              ranked
                .filter(
                  (candidate) =>
                    candidate.components.semantic >=
                    Math.max(0.5, (best?.components.semantic ?? 0) - 0.25),
                )
                .map((candidate) => candidate.entry.canonicalQuestion),
            ),
          ].slice(0, 3);
      const hasRecognizedAmbiguity =
        !matched &&
        hasDomainEvidence &&
        (best?.components.semantic ?? 0) >= 0.5 &&
        clarificationSuggestions.length >= 2;
      result = {
        answer: matched
          ? best.entry.answer
          : hasRecognizedAmbiguity
            ? "Câu hỏi này có thể mang vài ý. Bạn muốn hỏi nội dung nào dưới đây?"
            : settings.fallbackResponse,
        result: matched ? "MATCHED" : "FALLBACK",
        knowledgeId: matched ? best.entry.id : null,
        score: matched ? best.score : null,
        relatedProductIds: matched
          ? await repository.listActiveRelatedProductIds(
              best.entry.relatedProductIds,
            )
          : [],
        suggestions: hasRecognizedAmbiguity ? clarificationSuggestions : [],
      };
    }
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
      eventName:
        result.result === "MATCHED" ? "chatbot_matched" : "chatbot_fallback",
      userId: input.user?.id,
      sessionId: input.sessionId,
      metadata: {
        queryId,
        ...(result.knowledgeId ? { knowledgeId: result.knowledgeId } : {}),
        ...(contextualProductId ? { productId: contextualProductId } : {}),
      },
    });
    await Promise.all([waitBriefly(queryWrite), waitBriefly(analyticsWrite)]);
    return result;
  }
}
