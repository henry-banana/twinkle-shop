import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { analyticsEvents } from "@/db/schema";
import {
  recordAnalyticsEvent,
  settleAnalyticsOperation,
} from "@/server/analytics/writer";

describe("analytics writer", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;

  beforeEach(async () => {
    const test = await createTestDatabase();
    db = test.db;
    close = test.close;
  });

  afterEach(async () => close());

  it("deduplicates a retried browser event ID", async () => {
    const eventId = crypto.randomUUID();
    const logger = { warn: vi.fn() };
    const first = await recordAnalyticsEvent(
      db,
      { eventId, eventName: "page_view", path: "/shop" },
      logger,
    );
    const replay = await recordAnalyticsEvent(
      db,
      { eventId, eventName: "page_view", path: "/shop" },
      logger,
    );
    const rows = await db
      .select()
      .from(analyticsEvents)
      .where(eq(analyticsEvents.eventId, eventId));

    expect(first.recorded).toBe(true);
    expect(replay.recorded).toBe(false);
    expect(rows).toHaveLength(1);
  });
  it("stops waiting for a slow analytics operation", async () => {
    const startedAt = performance.now();
    await settleAnalyticsOperation(new Promise(() => undefined), 20);
    expect(performance.now() - startedAt).toBeLessThan(150);
  });
});
