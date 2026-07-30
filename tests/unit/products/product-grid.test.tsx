import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductGrid } from "@/components/storefront/product-grid";
import type { PublicProduct } from "@/server/products/repository";

const product: PublicProduct = {
  id: "1",
  name: "Nơ đan len",
  slug: "no-dan-len",
  description: "Nơ thủ công",
  basePrice: 35000,
  availabilityStatus: "AVAILABLE",
  maxQuantityPerOrder: 5,
  isBestSeller: true,
  legacyImageUrl: null,
  category: { id: "c1", name: "Phụ kiện", slug: "phu-kien" },
  variants: [],
  images: [],
};

describe("ProductGrid", () => {
  it("renders an explicit empty state", () => {
    render(<ProductGrid products={[]} />);
    expect(screen.getByText("Chưa có sản phẩm phù hợp.")).toBeInTheDocument();
  });
  it("shows product, price, availability, and a labeled placeholder", () => {
    render(<ProductGrid products={[product]} />);
    expect(screen.getByText("Nơ đan len")).toBeInTheDocument();
    expect(screen.getByText(/35[.\s]000/)).toBeInTheDocument();
    expect(screen.getByText("Có sẵn")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Chưa có ảnh cho Nơ đan len" }),
    ).toBeInTheDocument();
  });
  it("uses the managed primary product image before the legacy fallback", () => {
    render(
      <ProductGrid
        products={[
          {
            ...product,
            legacyImageUrl: "/legacy.png",
            images: [
              {
                id: "image-1",
                url: "/api/assets/managed",
                altText: "Nơ hồng thủ công",
                isPrimary: true,
                sortOrder: 0,
              },
            ],
          },
        ]}
      />,
    );
    expect(
      screen.getByRole("img", { name: "Nơ hồng thủ công" }),
    ).toHaveAttribute("src", expect.stringContaining("/api/assets/managed"));
  });
});
