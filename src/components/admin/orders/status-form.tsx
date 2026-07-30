"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function OrderStatusForm({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  return (
    <select
      aria-label="Cập nhật trạng thái"
      className="form-input min-w-36"
      defaultValue={status}
      disabled={saving}
      onChange={async (event) => {
        setSaving(true);
        await fetch(`/api/admin/orders/${id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: event.target.value }),
        });
        setSaving(false);
        router.refresh();
      }}
    >
      {[
        "PENDING_CONFIRMATION",
        "CONFIRMED",
        "PREPARING",
        "SHIPPING",
        "COMPLETED",
        "CANCELLED",
      ].map((value) => (
        <option key={value}>{value}</option>
      ))}
    </select>
  );
}
