import { describe, expect, it } from "vitest";
import { reduceCart } from "@/features/cart/reducer";
import { emptyCart } from "@/features/cart/schema";

const item = {
  productId: "11111111-1111-4111-8111-111111111111",
  variantId: "22222222-2222-4222-8222-222222222222",
  quantity: 1,
  maxQuantity: 3,
  display: {
    name: "Nơ",
    variantName: "Hồng",
    unitPrice: 35000,
    imageUrl: null,
  },
};
describe("cart reducer", () => {
  it("merges the same identity and clamps quantity", () => {
    const one = reduceCart(emptyCart, { type: "add", item });
    const result = reduceCart(one, {
      type: "add",
      item: { ...item, quantity: 5 },
    });
    expect(result.items[0].quantity).toBe(3);
  });
  it("keeps different variants separate", () => {
    const one = reduceCart(emptyCart, { type: "add", item });
    const result = reduceCart(one, {
      type: "add",
      item: { ...item, variantId: null },
    });
    expect(result.items).toHaveLength(2);
  });
  it("removes when quantity becomes zero", () => {
    const one = reduceCart(emptyCart, { type: "add", item });
    expect(
      reduceCart(one, {
        type: "setQuantity",
        identity: `${item.productId}:${item.variantId}`,
        quantity: 0,
      }).items,
    ).toHaveLength(0);
  });
});
