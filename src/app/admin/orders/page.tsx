import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { formatVnd } from "@/components/storefront/format";
import { OrderStatusForm } from "@/components/admin/orders/status-form";
import { ProofReview } from "@/components/admin/orders/proof-review";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import {
  getCurrentUserByToken,
  requireAdmin,
} from "@/server/auth/current-user";
import { OrderService } from "@/server/orders/service";
export const dynamic = "force-dynamic";
export default async function AdminOrdersPage() {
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
  const orders = await new OrderService(db).listAdmin(user);
  return (
    <main className="page-shell space-y-7 py-12">
      <div>
        <p className="eyebrow">Quản trị</p>
        <h1 className="font-serif text-4xl font-bold">Đơn hàng</h1>
      </div>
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
                <td className="p-4 font-bold">{order.code}</td>
                <td className="p-4">
                  {order.recipientName}
                  <small className="block">{order.phone}</small>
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
      </div>
    </main>
  );
}
