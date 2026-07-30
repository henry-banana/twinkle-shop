"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import type { PublicProduct } from "@/server/products/repository";
import { availabilityLabel, formatVnd } from "./format";

export function ProductCard({ product }: { product: PublicProduct }) {
  const [imageFailed, setImageFailed] = useState(false);
  const managedImage =
    product.images.find((image) => image.isPrimary) ?? product.images[0];
  const imageUrl = imageFailed
    ? null
    : (managedImage?.url ?? product.legacyImageUrl);
  const imageAlt = managedImage?.altText || product.name;
  const lowestPrice = Math.min(
    product.basePrice,
    ...product.variants.flatMap((variant) =>
      variant.priceOverride === null ? [] : [variant.priceOverride],
    ),
  );

  return (
    <article className="group overflow-hidden rounded-[2rem] border border-pink-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-square overflow-hidden bg-pink-50">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={imageAlt}
              fill
              unoptimized
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition duration-500 group-hover:scale-105"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div
              role="img"
              aria-label={`Chưa có ảnh cho ${product.name}`}
              className="flex h-full items-center justify-center text-5xl"
            >
              🧶
            </div>
          )}
          {product.isBestSeller && (
            <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[var(--pink-dark)]">
              Bán chạy
            </span>
          )}
        </div>
        <div className="space-y-2 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pink-dark)]">
            {product.category.name}
          </p>
          <h3 className="text-lg font-bold text-stone-800">{product.name}</h3>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-[var(--pink-dark)]">
              {formatVnd(lowestPrice)}
            </p>
            <span className="text-xs text-stone-600">
              {availabilityLabel[product.availabilityStatus]}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
