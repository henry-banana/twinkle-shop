import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ProductForm } from "@/components/admin/products/product-form";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import {
  getCurrentUserByToken,
  requireAdmin,
} from "@/server/auth/current-user";
import { ProductCategoryService } from "@/server/products/category-service";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  try {
    requireAdmin(user);
  } catch {
    redirect("/login?returnTo=/admin/products/new");
  }
  const categories = await new ProductCategoryService(db).list(user);
  return (
    <main className="page-shell space-y-7 py-12">
      <h1 className="font-serif text-4xl font-bold">Thêm sản phẩm</h1>
      <ProductForm categories={categories} />
    </main>
  );
}
