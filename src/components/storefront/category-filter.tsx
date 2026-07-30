import Link from "next/link";
import type { ProductCategory } from "@/db/schema";

export function CategoryFilter({
  categories,
  selected,
}: {
  categories: ProductCategory[];
  selected?: string;
}) {
  return (
    <nav aria-label="Lọc theo danh mục" className="flex flex-wrap gap-2">
      <Link
        href="/shop"
        aria-current={!selected ? "page" : undefined}
        className={`rounded-full border px-4 py-2 text-sm font-semibold ${!selected ? "border-[var(--pink-dark)] bg-[var(--pink-dark)] text-white" : "border-pink-200 bg-white"}`}
      >
        Tất cả
      </Link>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`/shop?category=${category.slug}`}
          aria-current={selected === category.slug ? "page" : undefined}
          className={`rounded-full border px-4 py-2 text-sm font-semibold ${selected === category.slug ? "border-[var(--pink-dark)] bg-[var(--pink-dark)] text-white" : "border-pink-200 bg-white"}`}
        >
          {category.name}
        </Link>
      ))}
    </nav>
  );
}
