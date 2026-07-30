import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { OrderStatusForm } from "@/components/admin/orders/status-form";
import { ProofReview } from "@/components/admin/orders/proof-review";
import { formatVnd } from "@/components/storefront/format";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import {
  getCurrentUserByToken,
  requireAdmin,
} from "@/server/auth/current-user";
import { AuthError } from "@/server/auth/service";
import { OrderService } from "@/server/orders/service";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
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
  let order;
  try {
    order = await new OrderService(db).getAdmin(user, (await params).id);
  } catch (error) {
    if (error instanceof AuthError && error.status === 404) notFound();
    throw error;
  }

  return (
    <main className="page-shell space-y-7 py-12">
      <div>
        <Link className="text-sm font-bold underline" href="/admin/orders">
          ← Quay lại danh sách
        </Link>
        <p className="eyebrow mt-5">Đơn hàng</p>
        <h1 className="font-serif text-4xl font-bold">{order.code}</h1>
        <p className="mt-2 text-stone-600">
          {order.recipientName} · {order.phone}
        </p>
      </div>

      <section className="grid gap-5 rounded-3xl border border-pink-100 bg-white p-6 md:grid-cols-2">
        <div className="space-y-2 text-sm">
          <p>Giao nhận: {order.deliveryMethod}</p>
          <p>Địa chỉ: {order.address || "Nhận tại cửa hàng"}</p>
          <p>Thanh toán: {order.paymentMethod}</p>
          <p className="font-bold">Tổng cộng: {formatVnd(order.total)}</p>
          {order.paymentProofAssetId && (
            <ProofReview
              orderId={order.id}
              assetId={order.paymentProofAssetId}
              status={order.paymentProofStatus}
            />
          )}
        </div>
        <OrderStatusForm id={order.id} status={order.status} withNote />
      </section>

      <section className="rounded-3xl border border-pink-100 bg-white p-6">
        <h2 className="font-serif text-2xl font-bold">Sản phẩm</h2>
        <div className="mt-4 space-y-3">
          {order.items.map((item) => (
            <div className="flex justify-between gap-4" key={item.id}>
              <p>
                {item.productName}
                {item.variantName ? ` · ${item.variantName}` : ""} ×{" "}
                {item.quantity}
              </p>
              <strong>{formatVnd(item.lineTotal)}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-pink-100 bg-white p-6">
        <h2 className="font-serif text-2xl font-bold">Lịch sử trạng thái</h2>
        <ol className="mt-4 space-y-3">
          {order.history.map((entry) => (
            <li className="border-l-2 border-pink-200 pl-4" key={entry.id}>
              <p className="font-bold">
                {entry.previousStatus ?? "Khởi tạo"} → {entry.newStatus}
              </p>
              <p className="text-sm text-stone-600">
                {entry.createdAt.toLocaleString("vi-VN")}
                {entry.note ? ` · ${entry.note}` : ""}
              </p>
            </li>
          ))}
        </ol>
      </section>
      {order.proofRevisions.length > 0 && (
        <section className="rounded-3xl border border-pink-100 bg-white p-6">
          <h2 className="font-serif text-2xl font-bold">
            Lịch sử ảnh thanh toán
          </h2>
          <ol className="mt-4 space-y-3">
            {order.proofRevisions.map((revision) => (
              <li className="border-l-2 border-pink-200 pl-4" key={revision.id}>
                <a
                  className="font-bold underline"
                  href={`/api/assets/${revision.assetId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Xem ảnh · {revision.status}
                </a>
                <p className="text-sm text-stone-600">
                  {revision.createdAt.toLocaleString("vi-VN")}
                  {revision.note ? ` · ${revision.note}` : ""}
                  {revision.supersededAt ? " · Đã được thay thế" : ""}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
