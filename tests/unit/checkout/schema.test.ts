import { describe, expect, it } from "vitest";
import { checkoutSchema } from "@/lib/validation/checkout";
const base = {
  recipientName: "Lan Anh",
  phone: "0901234567",
  address: null,
  deliveryMethod: "PICKUP",
  paymentMethod: "COD",
  paymentProofAssetId: null,
  idempotencyKey: "11111111-1111-4111-8111-111111111111",
  items: [
    {
      productId: "22222222-2222-4222-8222-222222222222",
      variantId: null,
      quantity: 1,
    },
  ],
};
describe("checkout schema", () => {
  it("allows pickup without an address", () =>
    expect(checkoutSchema.safeParse(base).success).toBe(true));
  it("requires a shipping address", () =>
    expect(
      checkoutSchema.safeParse({ ...base, deliveryMethod: "INNER_CITY" })
        .success,
    ).toBe(false));
  it("requires proof for bank transfer", () =>
    expect(
      checkoutSchema.safeParse({ ...base, paymentMethod: "BANK_TRANSFER" })
        .success,
    ).toBe(false));
  it("strips unrelated account fields", () => {
    const result = checkoutSchema.parse({
      ...base,
      email: "other@example.com",
      role: "ADMIN",
    });
    expect(result).not.toHaveProperty("email");
  });
});
