import Link from "next/link";
import { getDatabase } from "@/db/client";
import { ProductGrid } from "@/components/storefront/product-grid";
import { ProductRepository } from "@/server/products/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await new ProductRepository(
    await getDatabase(),
  ).listPublicProducts({ bestseller: true });
  return (
    <main>
      <section className="page-shell grid min-h-[32rem] items-center gap-10 py-16 md:grid-cols-[1.15fr_.85fr]">
        <div className="space-y-6">
          <p className="eyebrow">Đan tay tại Việt Nam</p>
          <h1 className="max-w-3xl font-serif text-5xl font-bold leading-tight text-stone-800 md:text-7xl">
            Một chút ấm áp,{" "}
            <span className="text-[var(--pink-dark)]">móc bằng trái tim.</span>
          </h1>
          <p className="max-w-xl text-lg leading-8 text-stone-600">
            Những món đồ len nhỏ xinh dành cho ngày thường thêm dịu dàng và
            những món quà được nhớ thật lâu.
          </p>
          <Link
            href="/shop"
            className="button-primary inline-flex rounded-full"
          >
            Khám phá cửa hàng
          </Link>
        </div>
        <div className="flex aspect-square items-center justify-center rounded-[4rem] bg-gradient-to-br from-pink-100 via-white to-purple-100 text-8xl shadow-xl">
          🧶🎀
        </div>
      </section>
      <section className="page-shell space-y-8 py-16">
        <div>
          <p className="eyebrow">Khách thương chọn nhiều</p>
          <h2 className="mt-2 font-serif text-3xl font-bold">
            Sản phẩm bán chạy
          </h2>
        </div>
        <ProductGrid
          products={products}
          emptyMessage="Chưa có sản phẩm bán chạy."
        />
      </section>
    </main>
  );
}
