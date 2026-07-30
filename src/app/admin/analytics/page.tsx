import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import {
  getCurrentUserByToken,
  requireAdmin,
} from "@/server/auth/current-user";
import { getAnalyticsSummary } from "@/server/analytics/summary";
import {
  ConversionFunnel,
  HorizontalBarChart,
  DonutMetric,
} from "@/components/admin/analytics-charts";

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
  const c = summary.counts;

  const kpiCards = [
    { key: "product_view", label: "Lượt xem sản phẩm", icon: "👁" },
    { key: "add_to_cart", label: "Thêm giỏ hàng", icon: "🛒" },
    { key: "checkout_started", label: "Bắt đầu thanh toán", icon: "💳" },
    { key: "order_created", label: "Đơn thành công", icon: "✅" },
    { key: "chatbot_matched", label: "Chatbot khớp", icon: "🤖" },
    { key: "chatbot_fallback", label: "Chatbot fallback", icon: "❓" },
  ];

  const funnelSteps = [
    { label: "Xem sản phẩm", value: c.product_view ?? 0 },
    { label: "Thêm vào giỏ", value: c.add_to_cart ?? 0 },
    { label: "Bắt đầu thanh toán", value: c.checkout_started ?? 0 },
    { label: "Đặt hàng thành công", value: c.order_created ?? 0 },
  ];

  const chatbotTotal = (c.chatbot_matched ?? 0) + (c.chatbot_fallback ?? 0);

  return (
    <main className="page-shell space-y-10 py-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{requestedDays} ngày gần nhất</p>
          <h1 className="font-serif text-4xl font-bold">Phân tích</h1>
        </div>
        <form className="flex items-end gap-3">
          <label className="space-y-1 text-sm font-bold">
            Số ngày
            <input
              className="form-input w-28"
              defaultValue={requestedDays}
              max={366}
              min={1}
              name="days"
              type="number"
            />
          </label>
          <button className="button-secondary rounded-full">Áp dụng</button>
        </form>
      </div>

      {summary.queryDataStatus === "DEGRADED" && (
        <p
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm"
          role="alert"
        >
          Dữ liệu câu hỏi chatbot đang thiếu một phần do lỗi ghi nhận.
        </p>
      )}

      {/* KPI Cards */}
      <section aria-label="Tổng quan">
        <h2 className="mb-4 font-serif text-xl font-bold text-stone-700">
          Tổng quan
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {kpiCards.map(({ key, label, icon }) => (
            <article
              key={key}
              className="rounded-3xl border border-pink-100 bg-white p-5"
            >
              <span className="text-2xl" aria-hidden>
                {icon}
              </span>
              <p className="mt-2 text-xs font-semibold text-stone-500">
                {label}
              </p>
              <p className="mt-1 text-3xl font-bold text-stone-900">
                {(c[key] ?? 0).toLocaleString("vi-VN")}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Funnel + Chatbot */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Conversion Funnel */}
        <article className="col-span-2 rounded-3xl border border-pink-100 bg-white p-6">
          <h2 className="font-serif text-xl font-bold">Phễu chuyển đổi</h2>
          <p className="mt-1 text-sm text-stone-500">
            Từ xem sản phẩm đến đặt hàng thành công
          </p>
          <div className="mt-6">
            <ConversionFunnel steps={funnelSteps} />
          </div>
        </article>

        {/* Chatbot */}
        <article className="rounded-3xl border border-pink-100 bg-white p-6">
          <h2 className="font-serif text-xl font-bold">Chatbot</h2>
          <p className="mt-1 text-sm text-stone-500">Tỉ lệ khớp câu hỏi</p>
          <div className="mt-6 flex justify-center">
            <DonutMetric
              value={c.chatbot_matched ?? 0}
              total={chatbotTotal}
              label={`${(c.chatbot_matched ?? 0).toLocaleString("vi-VN")} / ${chatbotTotal.toLocaleString("vi-VN")} câu hỏi`}
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-center text-sm">
            <div className="rounded-2xl bg-pink-50 p-3">
              <p className="font-bold text-[var(--pink-dark)]">
                {(c.chatbot_matched ?? 0).toLocaleString("vi-VN")}
              </p>
              <p className="text-xs text-stone-500">Khớp</p>
            </div>
            <div className="rounded-2xl bg-stone-50 p-3">
              <p className="font-bold text-stone-700">
                {(c.chatbot_fallback ?? 0).toLocaleString("vi-VN")}
              </p>
              <p className="text-xs text-stone-500">Fallback</p>
            </div>
          </div>
        </article>
      </div>

      {/* Top Products */}
      <div className="grid gap-6 lg:grid-cols-2">
        <article className="rounded-3xl border border-pink-100 bg-white p-6">
          <h2 className="font-serif text-xl font-bold">
            👁 Sản phẩm được xem nhiều
          </h2>
          <div className="mt-5">
            <HorizontalBarChart
              rows={summary.mostViewedProducts.map((r) => ({
                label: r.name,
                value: r.total,
              }))}
              color="#d96b8c"
            />
          </div>
        </article>

        <article className="rounded-3xl border border-pink-100 bg-white p-6">
          <h2 className="font-serif text-xl font-bold">
            🛒 Sản phẩm được thêm nhiều
          </h2>
          <div className="mt-5">
            <HorizontalBarChart
              rows={summary.mostAddedProducts.map((r) => ({
                label: r.name,
                value: r.total,
              }))}
              color="#984761"
            />
          </div>
        </article>
      </div>

      {/* Fallback Questions */}
      <article className="rounded-3xl border border-pink-100 bg-white p-6">
        <h2 className="font-serif text-xl font-bold">
          ❓ Câu hỏi fallback thường gặp
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          Những câu chatbot chưa trả lời được — cân nhắc bổ sung vào knowledge
          base
        </p>
        <div className="mt-5">
          <HorizontalBarChart
            rows={summary.frequentFallbackQuestions.map((r) => ({
              label: r.question,
              value: r.total,
            }))}
            color="#c45c7a"
          />
        </div>
      </article>
    </main>
  );
}
