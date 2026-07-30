import type { PgliteAppDatabase } from "@/db/client";
import { analyticsEvents } from "@/db/schema";
import { analyticsEventNameSchema, sanitizeEventMetadata } from "./events";

export async function settleAnalyticsOperation(
  operation: Promise<unknown>,
  timeoutMs = 100,
) {
  let timeout: ReturnType<typeof setTimeout>;
  await Promise.race([
    operation,
    new Promise((resolve) => {
      timeout = setTimeout(resolve, timeoutMs);
    }),
  ]).finally(() => clearTimeout(timeout));
}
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
        metadata: sanitizeEventMetadata(eventName, input.metadata) as Record<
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
