import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AddToCartForm } from "@/features/cart/add-to-cart-form";
import { CartProvider } from "@/features/cart/cart-provider";

const product = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Nơ đan len",
  basePrice: 35_000,
  imageUrl: null,
  maxQuantity: 3,
  available: true,
  variants: [
    {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Hồng Dâu Tây",
      priceOverride: null,
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      name: "Đỏ Rượu Vang",
      priceOverride: null,
    },
  ],
};

describe("AddToCartForm", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null)));
  });

  it("shows the submitted product and variant after adding to the cart", async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <AddToCartForm product={product} />
      </CartProvider>,
    );

    await user.click(screen.getByRole("radio", { name: /^Hồng Dâu Tây$/ }));
    await user.click(screen.getByRole("button", { name: "Thêm vào giỏ" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Đã thêm Nơ đan len – Hồng Dâu Tây vào giỏ.",
    );
    expect(
      screen.getByRole("button", { name: "Đã thêm ✓" }),
    ).toBeVisible();
  });
});
