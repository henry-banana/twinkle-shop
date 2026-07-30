import { getDatabase } from "@/db/client";
import { CategoryFilter } from "@/components/storefront/category-filter";
import { ProductGrid } from "@/components/storefront/product-grid";
import { ProductRepository } from "@/server/products/repository";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const repository = new ProductRepository(await getDatabase());
  const [categories, products] = await Promise.all([
    repository.listPublicCategories(),
    repository.listPublicProducts({ category }),
  ]);
  return (
    <main className="page-shell space-y-8 py-12">
      <div>
        <p className="eyebrow">Tất cả sản phẩm</p>
        <h1 className="mt-2 font-serif text-4xl font-bold">
          Cửa hàng len nhỏ xinh
        </h1>
      </div>
      <CategoryFilter categories={categories} selected={category} />
      <ProductGrid products={products} />
    </main>
  );
}
