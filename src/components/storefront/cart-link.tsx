"use client";

import Link from "next/link";
import { useCart } from "@/features/cart/use-cart";

export function CartLink() {
  const { state, hydrated } = useCart();
  const itemCount = state.items.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const hasItems = hydrated && itemCount > 0;

  return (
    <Link
      href="/cart"
      aria-label={hasItems ? `Giỏ hàng, ${itemCount} sản phẩm` : "Giỏ hàng"}
      className="inline-flex items-center gap-1.5"
    >
      Giỏ hàng
      {hasItems && (
        <span
          aria-hidden="true"
          className="inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[var(--pink-dark)] px-1 text-xs font-bold text-white"
        >
          {itemCount}
        </span>
      )}
    </Link>
  );
}
