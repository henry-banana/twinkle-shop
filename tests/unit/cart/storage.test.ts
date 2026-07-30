import { describe, expect, it } from "vitest";
import { parseStoredCart } from "@/features/cart/storage";
const valid = {
  productId: "11111111-1111-4111-8111-111111111111",
  variantId: null,
  quantity: 1,
  maxQuantity: 3,
  display: { name: "Nơ", variantName: null, unitPrice: 35000, imageUrl: null },
};
describe("cart storage", () => {
  it("loads valid version one", () =>
    expect(
      parseStoredCart(JSON.stringify({ version: 1, items: [valid] })).items,
    ).toHaveLength(1));
  it("drops malformed rows without losing valid ones", () =>
    expect(
      parseStoredCart(
        JSON.stringify({ version: 1, items: [{ nope: true }, valid] }),
      ).items,
    ).toHaveLength(1));
  it("falls back on malformed JSON", () =>
    expect(parseStoredCart("{")).toEqual({ version: 1, items: [] }));
});
