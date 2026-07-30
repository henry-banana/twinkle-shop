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
export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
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
  const requestedDays = Number((await searchParams).days ?? 30);
  const summary = await getAnalyticsSummary(db, requestedDays);
  const labels: Record<string, string> = {
    product_view: "Lượt xem sản phẩm",
    add_to_cart: "Thêm giỏ hàng",
    checkout_started: "Bắt đầu thanh toán",
    order_created: "Đơn thành công",
    chatbot_matched: "Chatbot khớp",
    chatbot_fallback: "Chatbot fallback",
  };
  return (
    <main className="page-shell space-y-8 py-12">
      <div>
        <p className="eyebrow">{requestedDays} ngày gần nhất</p>
        <h1 className="font-serif text-4xl font-bold">Phân tích</h1>
      </div>
      <form className="flex items-end gap-3">
        <label className="space-y-1 text-sm font-bold">
          Số ngày
          <input
            className="form-input w-32"
            defaultValue={requestedDays}
            max={366}
            min={1}
            name="days"
            type="number"
          />
        </label>
        <button className="button-secondary rounded-full">Áp dụng</button>
      </form>
      {summary.queryDataStatus === "DEGRADED" && (
        <p
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4"
          role="alert"
        >
          Dữ liệu câu hỏi chatbot đang thiếu một phần do lỗi ghi nhận. Các số
          liệu liên quan không nên được hiểu là đầy đủ.
        </p>
      )}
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
      <section className="grid gap-6 lg:grid-cols-3">
        {[
          ["Sản phẩm được xem nhiều", summary.mostViewedProducts],
          ["Sản phẩm được thêm nhiều", summary.mostAddedProducts],
        ].map(([title, rows]) => (
          <article
            className="rounded-3xl border border-pink-100 bg-white p-6"
            key={title as string}
          >
            <h2 className="font-bold">{title as string}</h2>
            <ol className="mt-4 space-y-2">
              {(rows as typeof summary.mostViewedProducts).map((row) => (
                <li className="flex justify-between gap-3" key={row.productId}>
                  <span>{row.name}</span>
                  <b>{row.total}</b>
                </li>
              ))}
            </ol>
          </article>
        ))}
        <article className="rounded-3xl border border-pink-100 bg-white p-6">
          <h2 className="font-bold">Câu hỏi fallback thường gặp</h2>
          <ol className="mt-4 space-y-2">
            {summary.frequentFallbackQuestions.map((row) => (
              <li className="flex justify-between gap-3" key={row.question}>
                <span>{row.question}</span>
                <b>{row.total}</b>
              </li>
            ))}
          </ol>
        </article>
      </section>
    </main>
  );
}
