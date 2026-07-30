import { getDatabase } from "@/db/client";
import { apiFailure, apiSuccess } from "@/lib/contracts/api";
import {
  browserEventNames,
  analyticsEventNameSchema,
} from "@/server/analytics/events";
import { recordAnalyticsEvent } from "@/server/analytics/writer";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";
import { z } from "zod";
export async function POST(request: Request) {
  try {
    enforceRateLimit(`analytics:${requestIdentity(request)}`, 120, 60_000);
    const body = (await readJson(request)) as Record<string, unknown>;
    const parsed = analyticsEventNameSchema.safeParse(body.eventName);
    const eventId = z.string().uuid().safeParse(body.eventId);
    if (!parsed.success || !browserEventNames.has(parsed.data))
      return json(
        apiFailure("EVENT_NOT_ALLOWED", "Sự kiện không được phép."),
        422,
      );
    if (!eventId.success)
      return json(
        apiFailure("VALIDATION_ERROR", "Mã sự kiện không hợp lệ."),
        400,
      );
    const db = await getDatabase();
    const user = await getCurrentUser(request, db);
    const result = await recordAnalyticsEvent(db, {
      eventId: eventId.data,
      eventName: parsed.data,
      sessionId: typeof body.sessionId === "string" ? body.sessionId : null,
      userId: user?.id,
      path: typeof body.path === "string" ? body.path : null,
      productId: typeof body.productId === "string" ? body.productId : null,
      metadata: body.metadata,
    });
    return json(apiSuccess(result), result.recorded ? 201 : 202);
  } catch (error) {
    return errorResponse(error);
  }
}
