import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatVnd } from "@/components/storefront/format";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import { getCurrentUserByToken } from "@/server/auth/current-user";
import { OrderService } from "@/server/orders/service";
export const dynamic = "force-dynamic";
export default async function MyOrdersPage() {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  if (!user) redirect("/login?returnTo=/account/orders");
  const orders = await new OrderService(db).listMine(user);
  return (
    <main className="page-shell space-y-7 py-12">
      <h1 className="font-serif text-4xl font-bold">Đơn hàng của bạn</h1>
      {orders.length ? (
        <div className="space-y-3">
          {orders.map((order) => (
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
        </div>
      ) : (
        <p>Chưa có đơn hàng nào.</p>
      )}
    </main>
  );
}
