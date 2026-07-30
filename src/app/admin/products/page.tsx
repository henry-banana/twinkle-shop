import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "@/db/client";
import { ProductTable } from "@/components/admin/products/product-table";
import { CategoryManager } from "@/components/admin/products/category-manager";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import {
  getCurrentUserByToken,
  requireAdmin,
} from "@/server/auth/current-user";
import { ProductRepository } from "@/server/products/repository";
import { ProductCategoryService } from "@/server/products/category-service";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  try {
    requireAdmin(user);
  } catch {
    redirect("/login?returnTo=/admin/products");
  }
  const page = Math.max(Number((await searchParams).page ?? 1) || 1, 1);
  const [rows, categories] = await Promise.all([
    new ProductRepository(db).listAdminProducts({ page }),
    new ProductCategoryService(db).list(user),
  ]);
  return (
    <main className="page-shell space-y-8 py-12">
      <div className="flex items-center justify-between">
        <div>
          <p className="eyebrow">Quản trị</p>
          <h1 className="font-serif text-4xl font-bold">Sản phẩm</h1>
        </div>
        <Link
          className="button-primary rounded-full"
          href="/admin/products/new"
        >
          Thêm sản phẩm
        </Link>
      </div>
      <CategoryManager categories={categories} />
      <ProductTable rows={rows} />
      <nav
        aria-label="Phân trang quản trị sản phẩm"
        className="flex justify-between"
      >
        {page > 1 ? (
          <Link
            className="button-secondary rounded-full"
            href={`/admin/products?page=${page - 1}`}
          >
            Trang trước
          </Link>
        ) : (
          <span />
        )}
        {rows.length === 20 && (
          <Link
            className="button-secondary rounded-full"
            href={`/admin/products?page=${page + 1}`}
          >
            Trang sau
          </Link>
        )}
      </nav>
    </main>
  );
}
