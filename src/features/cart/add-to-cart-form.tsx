"use client";
import { useState } from "react";
import { formatVnd } from "@/components/storefront/format";
import { useCart } from "./use-cart";

type Variant = { id: string; name: string; priceOverride: number | null };
export function AddToCartForm({
  product,
}: {
  product: {
    id: string;
    name: string;
    basePrice: number;
    imageUrl: string | null;
    maxQuantity: number;
    available: boolean;
    variants: Variant[];
  };
}) {
  const { add } = useCart();
  const [variantId, setVariantId] = useState(
    product.variants.length === 1 ? product.variants[0].id : "",
  );
  const [quantity, setQuantity] = useState(1);
  const selected = product.variants.find((variant) => variant.id === variantId);
  return (
    <div className="space-y-5">
      <fieldset className="space-y-3">
        <legend className="font-bold">Chọn mẫu</legend>
        {product.variants.map((variant) => (
          <label
            key={variant.id}
            className="mr-2 inline-flex cursor-pointer items-center gap-2 rounded-full border border-pink-200 bg-white px-4 py-2"
          >
            <input
              type="radio"
              name="variant"
              checked={variantId === variant.id}
              onChange={() => setVariantId(variant.id)}
            />
            {variant.name}
            {variant.priceOverride !== null &&
              ` · ${formatVnd(variant.priceOverride)}`}
          </label>
        ))}
      </fieldset>
      <label className="block max-w-32">
        <span className="form-label">Số lượng</span>
        <input
          className="form-input"
          type="number"
          min="1"
          max={product.maxQuantity}
          value={quantity}
          onChange={(event) =>
            setQuantity(
              Math.max(
                1,
                Math.min(product.maxQuantity, Number(event.target.value)),
              ),
            )
          }
        />
      </label>
      <button
        type="button"
        disabled={
          !product.available || (product.variants.length > 0 && !selected)
        }
        className="button-primary rounded-full"
        onClick={() =>
          add({
            productId: product.id,
            variantId: selected?.id ?? null,
            quantity,
            maxQuantity: product.maxQuantity,
            display: {
              name: product.name,
              variantName: selected?.name ?? null,
              unitPrice: selected?.priceOverride ?? product.basePrice,
              imageUrl: product.imageUrl,
            },
          })
        }
      >
        {product.available ? "Thêm vào giỏ" : "Tạm hết hàng"}
      </button>
      {product.variants.length > 1 && !selected && (
        <p className="text-sm text-stone-600">Vui lòng chọn một mẫu.</p>
      )}
    </div>
  );
}
