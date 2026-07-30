"use client";
export function trackEvent(
  eventName: string,
  data: Record<string, unknown> = {},
) {
  try {
    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        eventId: crypto.randomUUID(),
        eventName,
        ...data,
      }),
    }).catch(() => undefined);
  } catch {
    /* analytics never blocks the product */
  }
}
