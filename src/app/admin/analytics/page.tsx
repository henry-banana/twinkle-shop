import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import {
  getCurrentUserByToken,
  requireAdmin,
} from "@/server/auth/current-user";
import { getAnalyticsSummary } from "@/server/analytics/summary";
export const dynamic = "force-dynamic";
export default async function AnalyticsPage() {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  try {
    requireAdmin(user);
  } catch {
    redirect("/login?returnTo=/admin/analytics");
  }
  const summary = await getAnalyticsSummary(db);
  const labels: Record<string, string> = {
    page_view: "Lượt xem trang",
    add_to_cart: "Thêm giỏ hàng",
    checkout_started: "Bắt đầu thanh toán",
    order_created: "Đơn thành công",
    chatbot_question_submitted: "Câu hỏi chatbot",
  };
  return (
    <main className="page-shell space-y-8 py-12">
      <div>
        <p className="eyebrow">30 ngày gần nhất</p>
        <h1 className="font-serif text-4xl font-bold">Phân tích</h1>
      </div>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(labels).map(([key, label]) => (
          <article
            key={key}
            className="rounded-3xl border border-pink-100 bg-white p-6"
          >
            <h2 className="text-sm text-stone-500">{label}</h2>
            <p className="mt-2 text-3xl font-bold">
              {summary.counts[key] ?? 0}
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}
