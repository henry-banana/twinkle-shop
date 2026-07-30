import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/storefront/product-gallery";
import { availabilityLabel, formatVnd } from "@/components/storefront/format";
import { getDatabase } from "@/db/client";
import { ProductRepository } from "@/server/products/repository";
import { AddToCartForm } from "@/features/cart/add-to-cart-form";
import { ProductViewTracker } from "@/features/analytics/product-view-tracker";
import { ContactLink } from "@/components/storefront/contact-link";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await new ProductRepository(
    await getDatabase(),
  ).getPublicProductBySlug(slug);
  if (!product) notFound();
  return (
    <main className="page-shell grid gap-10 py-12 md:grid-cols-2">
      <ProductViewTracker productId={product.id} />
      <ProductGallery name={product.name} images={product.images} />
      <div className="space-y-6 py-4">
        <p className="eyebrow">{product.category.name}</p>
        <h1 className="font-serif text-4xl font-bold">{product.name}</h1>
        <p className="text-2xl font-bold text-[var(--pink-dark)]">
          {formatVnd(product.basePrice)}
        </p>
        <p className="leading-7 text-stone-600">{product.description}</p>
        <p className="text-sm font-semibold">
          {availabilityLabel[product.availabilityStatus]}
        </p>
        <AddToCartForm
          product={{
            id: product.id,
            name: product.name,
            basePrice: product.basePrice,
            imageUrl: product.legacyImageUrl,
            maxQuantity: product.maxQuantityPerOrder,
            available: product.availabilityStatus !== "OUT_OF_STOCK",
            variants: product.variants.map(({ id, name, priceOverride }) => ({
              id,
              name,
              priceOverride,
            })),
          }}
        />
        <ContactLink className="button-secondary inline-flex rounded-full">
          Liên hệ đặt làm theo yêu cầu
        </ContactLink>
      </div>
    </main>
  );
}
