import { getDatabase } from "@/db/client";
import { CategoryFilter } from "@/components/storefront/category-filter";
import { ProductGrid } from "@/components/storefront/product-grid";
import { ProductRepository } from "@/server/products/repository";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    bestseller?: string;
    page?: string;
  }>;
}) {
  const { category, bestseller, page: pageValue } = await searchParams;
  const page = Math.max(Number(pageValue ?? 1) || 1, 1);
  const onlyBestsellers = bestseller === "true";
  const repository = new ProductRepository(await getDatabase());
  const [categories, products] = await Promise.all([
    repository.listPublicCategories(),
    repository.listPublicProducts({
      category,
      bestseller: onlyBestsellers,
      page,
    }),
  ]);
  return (
    <main className="page-shell space-y-8 py-12">
      <div>
        <p className="eyebrow">Tất cả sản phẩm</p>
        <h1 className="mt-2 font-serif text-4xl font-bold">
          Cửa hàng len nhỏ xinh
        </h1>
      </div>
      <CategoryFilter
        categories={categories}
        selected={category}
        bestseller={onlyBestsellers}
      />
      <div className="flex flex-wrap gap-2">
        <Link
          className={`rounded-full border px-4 py-2 text-sm font-semibold ${onlyBestsellers ? "border-[var(--pink-dark)] bg-[var(--pink-dark)] text-white" : "border-pink-200 bg-white"}`}
          href={`/shop?${new URLSearchParams({ ...(category ? { category } : {}), ...(onlyBestsellers ? {} : { bestseller: "true" }) })}`}
        >
          Sản phẩm bán chạy
        </Link>
      </div>
      <ProductGrid products={products} />
      <nav aria-label="Phân trang sản phẩm" className="flex justify-between">
        {page > 1 ? (
          <Link
            className="button-secondary rounded-full"
            href={`/shop?${new URLSearchParams({ ...(category ? { category } : {}), ...(onlyBestsellers ? { bestseller: "true" } : {}), page: String(page - 1) })}`}
          >
            Trang trước
          </Link>
        ) : (
          <span />
        )}
        {products.length === 24 && (
          <Link
            className="button-secondary rounded-full"
            href={`/shop?${new URLSearchParams({ ...(category ? { category } : {}), ...(onlyBestsellers ? { bestseller: "true" } : {}), page: String(page + 1) })}`}
          >
            Trang sau
          </Link>
        )}
      </nav>
    </main>
  );
}
