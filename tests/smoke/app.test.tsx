import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteHeader } from "@/components/storefront/site-header";
import { CartProvider } from "@/features/cart/cart-provider";

describe("home page", () => {
  it("exposes the Twinkle Heart identity and main navigation", () => {
    render(
      <CartProvider>
        <SiteHeader />
      </CartProvider>,
    );
    expect(screen.getByRole("link", { name: /Twinkle Heart/ })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Cửa hàng" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "href",
      "/#faq",
    );
    expect(screen.getByRole("link", { name: "Liên hệ" })).toHaveAttribute(
      "href",
      "/#contact",
    );
  });
});
