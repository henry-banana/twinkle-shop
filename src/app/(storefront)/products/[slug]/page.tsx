import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/storefront/product-gallery";
import { availabilityLabel, formatVnd } from "@/components/storefront/format";
import { getDatabase } from "@/db/client";
import { ProductRepository } from "@/server/products/repository";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await new ProductRepository(await getDatabase()).getPublicProductBySlug(slug);
  if (!product) notFound();
  return (
    <main className="page-shell grid gap-10 py-12 md:grid-cols-2">
      <ProductGallery name={product.name} imageUrl={product.legacyImageUrl} />
      <div className="space-y-6 py-4">
        <p className="eyebrow">{product.category.name}</p>
        <h1 className="font-serif text-4xl font-bold">{product.name}</h1>
        <p className="text-2xl font-bold text-[var(--pink-dark)]">{formatVnd(product.basePrice)}</p>
        <p className="leading-7 text-stone-600">{product.description}</p>
        <p className="text-sm font-semibold">{availabilityLabel[product.availabilityStatus]}</p>
        <fieldset className="space-y-3"><legend className="font-bold">Chọn mẫu</legend>{product.variants.map((variant, index) => <label key={variant.id} className="mr-2 inline-flex cursor-pointer items-center gap-2 rounded-full border border-pink-200 bg-white px-4 py-2"><input type="radio" name="variant" defaultChecked={index === 0} />{variant.name}</label>)}</fieldset>
        <button type="button" disabled={product.availabilityStatus === "OUT_OF_STOCK"} className="button-primary rounded-full">Thêm vào giỏ</button>
      </div>
    </main>
  );
}
