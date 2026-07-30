import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ProofReplacementForm } from "@/components/orders/proof-replacement-form";
import { OrderDetailCard } from "@/components/orders/order-detail-card";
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
      <OrderDetailCard order={order} />
      {order.paymentProofStatus === "REJECTED" && (
        <ProofReplacementForm code={order.code} />
      )}
    </main>
  );
}
