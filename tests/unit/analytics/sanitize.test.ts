import { describe, expect, it } from "vitest";
import { sanitizeMetadata } from "@/server/analytics/sanitize";
import { analyticsEventNameSchema } from "@/server/analytics/events";
import { sanitizeEventMetadata } from "@/server/analytics/events";
describe("analytics privacy", () => {
  it("rejects unknown event names", () =>
    expect(analyticsEventNameSchema.safeParse("steal_data").success).toBe(
      false,
    ));
  it("removes sensitive keys recursively without mutating input", () => {
    const input = {
      productId: "p1",
      nested: { authToken: "secret", quantity: 2 },
    };
    expect(sanitizeMetadata(input)).toEqual({
      productId: "p1",
      nested: { quantity: 2 },
    });
    expect(input.nested.authToken).toBe("secret");
  });
  it("keeps only bounded metadata keys allowed for the specific event", () => {
    expect(
      sanitizeEventMetadata("add_to_cart", {
        quantity: 2,
        variantId: "00000000-0000-4000-8000-000000000001",
        arbitrary: "must not persist",
        password: "must not persist",
      }),
    ).toEqual({
      quantity: 2,
      variantId: "00000000-0000-4000-8000-000000000001",
    });
    expect(
      sanitizeEventMetadata("chatbot_question_submitted", {
        question: "private free text",
      }),
    ).toEqual({});
  });
});
