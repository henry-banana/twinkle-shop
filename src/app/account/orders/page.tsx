import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatVnd } from "@/components/storefront/format";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import { getCurrentUserByToken } from "@/server/auth/current-user";
import { OrderService } from "@/server/orders/service";
export const dynamic = "force-dynamic";
export default async function MyOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  if (!user) redirect("/login?returnTo=/account/orders");
  const requestedPage = Number((await searchParams).page ?? 1);
  const result = await new OrderService(db).listMine(
    user,
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
  );
  return (
    <main className="page-shell space-y-7 py-12">
      <h1 className="font-serif text-4xl font-bold">Đơn hàng của bạn</h1>
      {result.items.length ? (
        <div className="space-y-3">
          {result.items.map((order) => (
            <Link
              key={order.id}
              href={`/account/orders/${order.code}`}
              className="flex items-center justify-between rounded-2xl border border-pink-100 bg-white p-5"
            >
              <span>
                <b>{order.code}</b>
                <small className="mt-1 block text-stone-500">
                  {order.status} · {order.createdAt.toLocaleDateString("vi-VN")}
                </small>
              </span>
              <b>{formatVnd(order.total)}</b>
            </Link>
          ))}
          <nav
            className="flex items-center justify-between pt-3"
            aria-label="Phân trang đơn hàng"
          >
            {result.page > 1 ? (
              <Link
                className="button-secondary rounded-full"
                href={`/account/orders?page=${result.page - 1}`}
              >
                Trang trước
              </Link>
            ) : (
              <span />
            )}
            <span className="text-sm text-stone-600">
              Trang {result.page} /{" "}
              {Math.max(1, Math.ceil(result.total / result.pageSize))}
            </span>
            {result.page * result.pageSize < result.total ? (
              <Link
                className="button-secondary rounded-full"
                href={`/account/orders?page=${result.page + 1}`}
              >
                Trang sau
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </div>
      ) : (
        <p>Chưa có đơn hàng nào.</p>
      )}
    </main>
  );
}
