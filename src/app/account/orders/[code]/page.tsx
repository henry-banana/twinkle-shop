import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { formatVnd } from "@/components/storefront/format";
import { ProofReplacementForm } from "@/components/orders/proof-replacement-form";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import { getCurrentUserByToken } from "@/server/auth/current-user";
import { OrderService } from "@/server/orders/service";
export const dynamic = "force-dynamic";
export default async function MyOrderPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  if (!user) redirect("/login");
  const order = await new OrderService(db).getMine(user, (await params).code);
  return (
    <main className="page-shell space-y-7 py-12">
      <div>
        <p className="eyebrow">{order.status}</p>
        <h1 className="font-serif text-4xl font-bold">Đơn {order.code}</h1>
      </div>
      <div className="rounded-3xl border border-pink-100 bg-white p-6">
        <p>
          {order.recipientName} · {order.phone}
        </p>
        {order.address && <p>{order.address}</p>}
        <p>
          Thanh toán: {order.paymentMethod} · {order.paymentProofStatus}
        </p>
        {order.paymentProofStatus === "REJECTED" && (
          <ProofReplacementForm code={order.code} />
        )}
        <div className="mt-5 space-y-2 border-t border-pink-100 pt-5">
          {order.items.map((item) => (
            <p key={item.id} className="flex justify-between">
              <span>
                {item.productName}
                {item.variantName && ` · ${item.variantName}`} × {item.quantity}
              </span>
              <b>{formatVnd(item.lineTotal)}</b>
            </p>
          ))}
        </div>
        <p className="mt-5 flex justify-between border-t border-pink-100 pt-5 text-xl font-bold">
          <span>Tổng</span>
          <span>{formatVnd(order.total)}</span>
        </p>
      </div>
    </main>
  );
}
