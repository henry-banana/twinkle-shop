import type { PublicProduct } from "@/server/products/repository";
import { ProductCard } from "./product-card";

export function ProductGrid({
  products,
  emptyMessage = "Chưa có sản phẩm phù hợp.",
}: {
  products: PublicProduct[];
  emptyMessage?: string;
}) {
  if (!products.length) {
    return (
      <div className="rounded-3xl border border-dashed border-pink-200 bg-white/70 px-6 py-14 text-center text-stone-600">
        {emptyMessage}
      </div>
    );
  }
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
