"use client";
import { useState, type FormEvent } from "react";
import type { SiteSettings } from "@/server/settings/contract";
const labels: Record<keyof SiteSettings, string> = {
  shop_name: "Tên shop",
  instagram_url: "Instagram URL",
  pickup_address: "Địa chỉ nhận hàng",
  pickup_delivery_label: "Nhãn nhận tại shop",
  inner_city_delivery_label: "Nhãn giao nội thành",
  outer_city_delivery_label: "Nhãn giao ngoại thành/tỉnh",
  inner_city_shipping_fee_vnd: "Phí nội thành (VND)",
  outer_city_shipping_fee_vnd: "Phí ngoại thành (VND)",
  bank_name: "Tên ngân hàng",
  bank_account_number: "Số tài khoản",
  bank_account_holder: "Chủ tài khoản",
  bank_transfer_instructions: "Hướng dẫn chuyển khoản",
  bank_transfer_qr: "QR URL hoặc asset",
  chatbot_fallback_response: "Câu fallback chatbot",
  chatbot_match_threshold: "Ngưỡng khớp chatbot",
  chatbot_timeout_ms: "Timeout chatbot (ms)",
  maximum_image_upload_bytes: "Dung lượng ảnh tối đa (bytes)",
};
const numeric = new Set<keyof SiteSettings>([
  "inner_city_shipping_fee_vnd",
  "outer_city_shipping_fee_vnd",
  "chatbot_match_threshold",
  "chatbot_timeout_ms",
  "maximum_image_upload_bytes",
]);
export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const payload = Object.fromEntries(
      (Object.keys(settings) as Array<keyof SiteSettings>).map((key) => [
        key,
        numeric.has(key) ? Number(data.get(key)) : String(data.get(key) ?? ""),
      ]),
    );
    const response = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    setMessage(
      response.ok
        ? "Đã lưu cấu hình."
        : (body.error?.message ?? "Không thể lưu cấu hình."),
    );
    setSaving(false);
  }
  return (
    <form
      onSubmit={submit}
      className="grid max-w-4xl gap-5 rounded-3xl border border-pink-100 bg-white p-6 sm:grid-cols-2"
    >
      {(
        Object.entries(settings) as Array<[keyof SiteSettings, string | number]>
      ).map(([key, value]) => (
        <label
          key={key}
          className={String(value).length > 100 ? "sm:col-span-2" : ""}
        >
          <span className="form-label">{labels[key]}</span>
          {String(value).length > 100 ? (
            <textarea
              className="form-input min-h-28"
              name={key}
              defaultValue={value}
            />
          ) : (
            <input
              className="form-input"
              name={key}
              type={
                numeric.has(key)
                  ? "number"
                  : key.includes("url")
                    ? "url"
                    : "text"
              }
              step={key === "chatbot_match_threshold" ? "0.01" : undefined}
              defaultValue={value}
            />
          )}
        </label>
      ))}
      <div className="sm:col-span-2">
        {message && (
          <p role="status" className="mb-3 text-sm font-semibold">
            {message}
          </p>
        )}
        <button className="button-primary rounded-full" disabled={saving}>
          {saving ? "Đang lưu…" : "Lưu cấu hình"}
        </button>
      </div>
    </form>
  );
}
