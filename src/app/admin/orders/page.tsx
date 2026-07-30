import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { formatVnd } from "@/components/storefront/format";
import { OrderStatusForm } from "@/components/admin/orders/status-form";
import { ProofReview } from "@/components/admin/orders/proof-review";
import Link from "next/link";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import {
  getCurrentUserByToken,
  requireAdmin,
} from "@/server/auth/current-user";
import { OrderService } from "@/server/orders/service";
export const dynamic = "force-dynamic";
export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    paymentMethod?: string;
    page?: string;
  }>;
}) {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  try {
    requireAdmin(user);
  } catch {
    redirect("/login?returnTo=/admin/orders");
  }
  const filters = await searchParams;
  const result = await new OrderService(db).listAdmin(user, {
    ...filters,
    page: Number(filters.page ?? 1),
  });
  const orders = result.items;
  const pageCount = Math.max(Math.ceil(result.total / result.pageSize), 1);
  return (
    <main className="page-shell space-y-7 py-12">
      <div>
        <p className="eyebrow">Quản trị</p>
        <h1 className="font-serif text-4xl font-bold">Đơn hàng</h1>
      </div>
      <form className="grid gap-3 rounded-2xl bg-white p-4 md:grid-cols-[1fr_auto_auto_auto]">
        <input
          aria-label="Tìm đơn hàng"
          className="form-input"
          defaultValue={filters.q}
          name="q"
          placeholder="Mã đơn, tên hoặc số điện thoại"
        />
        <select
          aria-label="Lọc trạng thái"
          className="form-input"
          defaultValue={filters.status}
          name="status"
        >
          <option value="">Tất cả trạng thái</option>
          {[
            "PENDING_CONFIRMATION",
            "CONFIRMED",
            "PREPARING",
            "SHIPPING",
            "COMPLETED",
            "CANCELLED",
          ].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <select
          aria-label="Lọc phương thức thanh toán"
          className="form-input"
          defaultValue={filters.paymentMethod}
          name="paymentMethod"
        >
          <option value="">Tất cả thanh toán</option>
          <option value="COD">COD</option>
          <option value="BANK_TRANSFER">Chuyển khoản</option>
        </select>
        <button className="button-primary rounded-full">Lọc</button>
      </form>
      <div className="overflow-x-auto rounded-3xl border border-pink-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-pink-50">
            <tr>
              <th className="p-4">Mã</th>
              <th className="p-4">Khách</th>
              <th className="p-4">Tổng</th>
              <th className="p-4">Ngày</th>
              <th className="p-4">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-t border-pink-50">
                <td className="p-4 font-bold">
                  <Link
                    className="underline"
                    href={`/admin/orders/${order.id}`}
                  >
                    {order.code}
                  </Link>
                </td>
                <td className="p-4">
                  {order.recipientName}
                  <small className="block">{order.phone}</small>
                  <small className="block">{order.customerEmail}</small>
                  {order.paymentProofAssetId && (
                    <ProofReview
                      orderId={order.id}
                      assetId={order.paymentProofAssetId}
                      status={order.paymentProofStatus}
                    />
                  )}
                </td>
                <td className="p-4">{formatVnd(order.total)}</td>
                <td className="p-4">
                  {order.createdAt.toLocaleDateString("vi-VN")}
                </td>
                <td className="p-4">
                  <OrderStatusForm id={order.id} status={order.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && (
          <p className="p-6 text-center text-stone-600">
            Không có đơn hàng phù hợp.
          </p>
        )}
      </div>
      <nav
        className="flex items-center justify-center gap-4"
        aria-label="Phân trang"
      >
        {result.page > 1 && (
          <Link
            className="button-secondary rounded-full"
            href={{
              pathname: "/admin/orders",
              query: { ...filters, page: result.page - 1 },
            }}
          >
            Trang trước
          </Link>
        )}
        <span>
          Trang {result.page}/{pageCount} · {result.total} đơn
        </span>
        {result.page < pageCount && (
          <Link
            className="button-secondary rounded-full"
            href={{
              pathname: "/admin/orders",
              query: { ...filters, page: result.page + 1 },
            }}
          >
            Trang sau
          </Link>
        )}
      </nav>
    </main>
  );
}
