"use client";
import Link from "next/link";
import { formatVnd } from "@/components/storefront/format";
import { cartIdentity } from "./schema";
import { useCart } from "./use-cart";

export function CartPage() {
  const { state, hydrated, setQuantity, remove } = useCart();
  if (!hydrated) return <p>Đang tải giỏ hàng…</p>;
  if (!state.items.length)
    return (
      <div className="rounded-3xl border border-dashed border-pink-200 bg-white p-12 text-center">
        <p className="text-lg">Giỏ hàng đang trống.</p>
        <Link
          className="button-primary mt-5 inline-flex rounded-full"
          href="/shop"
        >
          Chọn món xinh
        </Link>
      </div>
    );
  const subtotal = state.items.reduce(
    (sum, item) => sum + item.display.unitPrice * item.quantity,
    0,
  );
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-4">
        {state.items.map((item) => {
          const identity = cartIdentity(item);
          return (
            <article
              key={identity}
              className="flex flex-wrap items-center gap-4 rounded-3xl border border-pink-100 bg-white p-5"
            >
              <div className="flex-1">
                <h2 className="font-bold">{item.display.name}</h2>
                <p className="text-sm text-stone-500">
                  {item.display.variantName}
                </p>
                <p className="mt-1 font-semibold text-[var(--pink-dark)]">
                  {formatVnd(item.display.unitPrice)}
                </p>
              </div>
              <label>
                <span className="sr-only">Số lượng {item.display.name}</span>
                <input
                  className="form-input w-20"
                  type="number"
                  min="0"
                  max={item.maxQuantity}
                  value={item.quantity}
                  onChange={(event) =>
                    setQuantity(identity, Number(event.target.value))
                  }
                />
              </label>
              <button
                className="text-sm font-semibold text-red-700"
                onClick={() => remove(identity)}
              >
                Xóa
              </button>
            </article>
          );
        })}
      </div>
      <aside className="h-fit rounded-3xl border border-pink-100 bg-white p-6">
        <h2 className="text-xl font-bold">Tạm tính</h2>
        <p className="my-4 text-2xl font-bold text-[var(--pink-dark)]">
          {formatVnd(subtotal)}
        </p>
        <p className="mb-5 text-xs text-stone-500">
          Giá và phí sẽ được máy chủ xác nhận khi đặt hàng.
        </p>
        <Link href="/checkout" className="button-primary flex rounded-full">
          Tiến hành thanh toán
        </Link>
      </aside>
    </div>
  );
}
