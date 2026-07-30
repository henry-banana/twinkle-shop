import { describe, expect, it } from "vitest";
import { sanitizeMetadata } from "@/server/analytics/sanitize";
import { analyticsEventNameSchema } from "@/server/analytics/events";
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
});
