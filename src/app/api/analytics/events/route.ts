import { getDatabase } from "@/db/client";
import { apiFailure, apiSuccess } from "@/lib/contracts/api";
import {
  browserEventNames,
  analyticsEventNameSchema,
} from "@/server/analytics/events";
import { recordAnalyticsEvent } from "@/server/analytics/writer";
import { getCurrentUser } from "@/server/auth/current-user";
import { json, readJson } from "@/server/auth/http";
export async function POST(request: Request) {
  const body = (await readJson(request)) as Record<string, unknown>;
  const parsed = analyticsEventNameSchema.safeParse(body.eventName);
  if (!parsed.success || !browserEventNames.has(parsed.data))
    return json(
      apiFailure("EVENT_NOT_ALLOWED", "Sự kiện không được phép."),
      422,
    );
  const db = await getDatabase();
  const user = await getCurrentUser(request, db);
  const result = await recordAnalyticsEvent(db, {
    eventName: parsed.data,
    sessionId: typeof body.sessionId === "string" ? body.sessionId : null,
    userId: user?.id,
    path: typeof body.path === "string" ? body.path : null,
    productId: typeof body.productId === "string" ? body.productId : null,
    metadata: body.metadata,
  });
  return json(apiSuccess(result), result.recorded ? 201 : 202);
}
