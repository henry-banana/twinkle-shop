import { getDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { AuthError } from "@/server/auth/service";
import { ChatbotMatcher } from "@/server/chatbot/matcher";
import { enforceChatbotRateLimit } from "@/server/rate-limit";
export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as {
      question?: unknown;
      sessionId?: unknown;
    };
    if (typeof body.question !== "string" || typeof body.sessionId !== "string")
      throw new AuthError("VALIDATION_ERROR", "Câu hỏi không hợp lệ.", 400);
    enforceChatbotRateLimit(request, body.sessionId);
    const db = await getDatabase();
    const result = await new ChatbotMatcher(db).query({
      question: body.question,
      sessionId: body.sessionId,
      user: await getCurrentUser(request, db),
    });
    return json(apiSuccess(result));
  } catch (error) {
    return errorResponse(error);
  }
}
