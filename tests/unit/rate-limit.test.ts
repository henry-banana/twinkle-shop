import { describe, expect, it, vi } from "vitest";

import {
  enforceChatbotRateLimit,
  enforceRateLimitPolicy,
} from "@/server/rate-limit";

describe("release rate-limit policies", () => {
  it.each([
    ["login", 15 * 60_000],
    ["register", 60 * 60_000],
    ["orders", 10 * 60_000],
  ] as const)(
    "limits %s to five attempts and resets after its window",
    (policy, windowMs) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-07-30T00:00:00.000Z"));
      const identity = `${policy}:${crypto.randomUUID()}`;

      for (let attempt = 0; attempt < 5; attempt += 1) {
        expect(() => enforceRateLimitPolicy(policy, identity)).not.toThrow();
      }
      expect(() => enforceRateLimitPolicy(policy, identity)).toThrow(
        expect.objectContaining({ code: "RATE_LIMITED", status: 429 }),
      );

      vi.advanceTimersByTime(windowMs);
      expect(() => enforceRateLimitPolicy(policy, identity)).not.toThrow();
      vi.useRealTimers();
    },
  );

  it("limits chatbot independently by session plus hashed IP", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-30T00:00:00.000Z"));
    const request = new Request("http://localhost/api/chatbot/query", {
      headers: { "x-forwarded-for": "203.0.113.42" },
    });
    const firstSession = crypto.randomUUID();
    const secondSession = crypto.randomUUID();

    for (let attempt = 0; attempt < 30; attempt += 1)
      expect(() =>
        enforceChatbotRateLimit(request, firstSession),
      ).not.toThrow();
    expect(() => enforceChatbotRateLimit(request, firstSession)).toThrow(
      expect.objectContaining({ code: "RATE_LIMITED" }),
    );
    expect(() => enforceChatbotRateLimit(request, secondSession)).not.toThrow();
    vi.useRealTimers();
  });
});
