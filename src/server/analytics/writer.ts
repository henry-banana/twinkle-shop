import type { PgliteAppDatabase } from "@/db/client";
import { analyticsEvents } from "@/db/schema";
import { analyticsEventNameSchema } from "./events";
import { sanitizeMetadata } from "./sanitize";
export async function recordAnalyticsEvent(
  db: PgliteAppDatabase,
  input: {
    eventId?: string | null;
    eventName: unknown;
    sessionId?: string | null;
    userId?: string | null;
    path?: string | null;
    productId?: string | null;
    orderId?: string | null;
    metadata?: unknown;
  },
  logger: Pick<Console, "warn"> = console,
) {
  try {
    const eventName = analyticsEventNameSchema.parse(input.eventName);
    const [event] = await db
      .insert(analyticsEvents)
      .values({
        eventId: input.eventId || null,
        eventName,
        sessionId: input.sessionId || null,
        userId: input.userId || null,
        path: input.path?.slice(0, 500) || null,
        productId: input.productId || null,
        orderId: input.orderId || null,
        metadata: (sanitizeMetadata(input.metadata ?? {}) ?? {}) as Record<
          string,
          unknown
        >,
      })
      .returning();
    return { recorded: true, id: event.id };
  } catch (error) {
    logger.warn(
      "Analytics event was not recorded",
      error instanceof Error ? error.message : "unknown error",
    );
    return { recorded: false };
  }
}
