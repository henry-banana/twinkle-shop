"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function ProductActions({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function remove() {
    if (!window.confirm(`Xóa sản phẩm “${name}”?`)) return;
    setSaving(true);
    const response = await fetch(`/api/admin/products/${id}`, {
      method: "DELETE",
    });
    const body = await response.json();
    if (response.ok) {
      setMessage("Đã xóa sản phẩm.");
      router.refresh();
    } else if (
      body.error?.code === "PRODUCT_REFERENCED" &&
      window.confirm(
        "Sản phẩm đã có trong đơn hàng. Ngừng hiển thị thay vì xóa?",
      )
    ) {
      const deactivateResponse = await fetch(`/api/admin/products/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "deactivate" }),
      });
      const deactivateBody = await deactivateResponse.json();
      setMessage(
        deactivateResponse.ok
          ? "Đã ngừng hiển thị sản phẩm."
          : deactivateBody.error?.message,
      );
      if (deactivateResponse.ok) router.refresh();
    } else {
      setMessage(body.error?.message ?? "Không thể xóa sản phẩm.");
    }
    setSaving(false);
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Link
        className="font-semibold text-[var(--pink-dark)]"
        href={`/admin/products/${id}`}
      >
        Chỉnh sửa
      </Link>
      <button
        className="font-semibold text-red-700"
        disabled={saving}
        type="button"
        onClick={() => void remove()}
      >
        Xóa
      </button>
      <span className="text-xs" role="status">
        {message}
      </span>
    </div>
  );
}
