"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { formatVnd } from "@/components/storefront/format";
import { useCart } from "@/features/cart/use-cart";
import { trackEvent } from "@/features/analytics/client";

type Settings = {
  pickup_address: string;
  pickup_delivery_label: string;
  inner_city_delivery_label: string;
  outer_city_delivery_label: string;
  inner_city_shipping_fee_vnd: number;
  outer_city_shipping_fee_vnd: number;
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
  bank_transfer_instructions: string;
  bank_transfer_qr: string;
  maximum_image_upload_bytes: number;
};
export function CheckoutForm({
  user,
  settings,
}: {
  user: { name: string; email: string };
  settings: Settings;
}) {
  const router = useRouter();
  const { state, hydrated, clear, remove } = useCart();
  const [delivery, setDelivery] = useState<
    "PICKUP" | "INNER_CITY" | "OUTER_CITY"
  >("PICKUP");
  const [payment, setPayment] = useState<"COD" | "BANK_TRANSFER">("COD");
  const [proofId, setProofId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const subtotal = useMemo(
    () =>
      state.items.reduce(
        (sum, item) => sum + item.display.unitPrice * item.quantity,
        0,
      ),
    [state.items],
  );
  const fee =
    delivery === "PICKUP"
      ? 0
      : delivery === "INNER_CITY"
        ? settings.inner_city_shipping_fee_vnd
        : settings.outer_city_shipping_fee_vnd;
  async function upload(file?: File) {
    if (!file) return;
    setUploading(true);
    setError("");
    const form = new FormData();
    form.set("file", file);
    try {
      const response = await fetch("/api/uploads/payment-proof", {
        method: "POST",
        body: form,
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error?.message ?? "Không thể tải ảnh.");
      const previousProofId = proofId;
      setProofId(body.data.asset.id);
      if (previousProofId)
        void fetch(`/api/assets/${previousProofId}`, { method: "DELETE" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể tải ảnh.");
    } finally {
      setUploading(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    trackEvent("checkout_started");
    setSubmitting(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          recipientName: data.get("recipientName"),
          phone: data.get("phone"),
          address: delivery === "PICKUP" ? null : data.get("address"),
          deliveryMethod: delivery,
          paymentMethod: payment,
          paymentProofAssetId: proofId,
          idempotencyKey,
          items: state.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        if (body.error?.code === "ITEMS_UNAVAILABLE")
          for (const identity of body.error?.fieldErrors?.itemIdentities ?? [])
            if (typeof identity === "string") remove(identity);
        throw new Error(body.error?.message ?? "Không thể tạo đơn hàng.");
      }
      clear();
      router.push(`/orders/${body.data.order.code}/success`);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Không thể tạo đơn hàng.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  if (!hydrated) return <p>Đang tải giỏ hàng…</p>;
  if (!state.items.length)
    return <p>Giỏ hàng đang trống. Hãy chọn sản phẩm trước khi thanh toán.</p>;
  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6 rounded-3xl border border-pink-100 bg-white p-6">
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="form-label">Người nhận</span>
            <input
              className="form-input"
              name="recipientName"
              required
              defaultValue={user.name}
            />
          </label>
          <label>
            <span className="form-label">Email tài khoản</span>
            <input className="form-input" readOnly value={user.email} />
          </label>
        </div>
        <label>
          <span className="form-label">Số điện thoại</span>
          <input className="form-input" name="phone" required inputMode="tel" />
        </label>
        <fieldset className="space-y-3">
          <legend className="font-bold">Cách nhận hàng</legend>
          {[
            ["PICKUP", settings.pickup_delivery_label],
            ["INNER_CITY", settings.inner_city_delivery_label],
            ["OUTER_CITY", settings.outer_city_delivery_label],
          ].map(([value, label]) => (
            <label key={value} className="mr-4 inline-flex gap-2">
              <input
                type="radio"
                checked={delivery === value}
                onChange={() => setDelivery(value as typeof delivery)}
              />
              {label}
            </label>
          ))}
          {delivery === "PICKUP" ? (
            <p className="rounded-xl bg-pink-50 p-3 text-sm">
              {settings.pickup_address}
            </p>
          ) : (
            <label className="block">
              <span className="form-label">Địa chỉ giao hàng</span>
              <textarea className="form-input" name="address" required />
            </label>
          )}
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="font-bold">Thanh toán</legend>
          <label className="mr-4 inline-flex gap-2">
            <input
              type="radio"
              checked={payment === "COD"}
              onChange={() => {
                setPayment("COD");
                if (proofId) {
                  void fetch(`/api/assets/${proofId}`, { method: "DELETE" });
                  setProofId(null);
                }
              }}
            />
            COD
          </label>
          <label className="inline-flex gap-2">
            <input
              type="radio"
              checked={payment === "BANK_TRANSFER"}
              onChange={() => setPayment("BANK_TRANSFER")}
            />
            Chuyển khoản
          </label>
          {payment === "BANK_TRANSFER" && (
            <div className="space-y-2 rounded-xl bg-pink-50 p-4 text-sm">
              <p>
                <b>{settings.bank_name}</b> · {settings.bank_account_number} ·{" "}
                {settings.bank_account_holder}
              </p>
              <p>{settings.bank_transfer_instructions}</p>
              <label className="block">
                <span className="form-label">
                  Ảnh chuyển khoản (JPG/PNG/WebP)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => upload(event.target.files?.[0])}
                />
              </label>
              {uploading && <p>Đang tải ảnh…</p>}
              {proofId && (
                <p className="font-semibold text-green-700">
                  Đã tải ảnh thành công.
                </p>
              )}
            </div>
          )}
        </fieldset>
      </div>
      <aside className="h-fit rounded-3xl border border-pink-100 bg-white p-6">
        <h2 className="text-xl font-bold">Đơn hàng</h2>
        <div className="my-4 space-y-2 text-sm">
          {state.items.map((item) => (
            <div
              key={`${item.productId}:${item.variantId}`}
              className="flex justify-between gap-3"
            >
              <span>
                {item.display.name} × {item.quantity}
              </span>
              <span>{formatVnd(item.display.unitPrice * item.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="space-y-2 border-t border-pink-100 pt-4">
          <p className="flex justify-between">
            <span>Tạm tính</span>
            <span>{formatVnd(subtotal)}</span>
          </p>
          <p className="flex justify-between">
            <span>Phí giao</span>
            <span>{formatVnd(fee)}</span>
          </p>
          <p className="flex justify-between text-lg font-bold">
            <span>Tổng</span>
            <span>{formatVnd(subtotal + fee)}</span>
          </p>
        </div>
        <button
          className="button-primary mt-6 w-full rounded-full"
          disabled={
            submitting || uploading || (payment === "BANK_TRANSFER" && !proofId)
          }
        >
          {submitting ? "Đang tạo đơn…" : "Đặt hàng"}
        </button>
      </aside>
    </form>
  );
}
