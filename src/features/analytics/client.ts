"use client";
export function trackEvent(
  eventName: string,
  data: Record<string, unknown> = {},
) {
  try {
    const key = "twinkle-analytics-session";
    let sessionId = sessionStorage.getItem(key);
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem(key, sessionId);
    }
    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        eventId: crypto.randomUUID(),
        eventName,
        sessionId,
        path: location.pathname,
        ...data,
      }),
    }).catch(() => undefined);
  } catch {
    /* analytics never blocks the product */
  }
}
