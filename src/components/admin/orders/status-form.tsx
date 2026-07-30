"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function OrderStatusForm({
  id,
  status,
  withNote = false,
}: {
  id: string;
  status: string;
  withNote?: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(status);
  const [note, setNote] = useState("");
  const transitions: Record<string, string[]> = {
    PENDING_CONFIRMATION: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PREPARING", "CANCELLED"],
    PREPARING: ["SHIPPING", "CANCELLED"],
    SHIPPING: ["COMPLETED"],
    COMPLETED: [],
    CANCELLED: [],
  };
  const options = [status, ...(transitions[status] ?? [])];
  async function update(nextStatus: string, statusNote?: string) {
    setSaving(true);
    const response = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: nextStatus, note: statusNote }),
    });
    setSaving(false);
    if (response.ok) {
      setNote("");
      router.refresh();
    }
  }
  return (
    <div className="space-y-2">
      <select
        aria-label="Cập nhật trạng thái"
        className="form-input min-w-36"
        value={selectedStatus}
        disabled={saving}
        onChange={(event) => {
          const nextStatus = event.target.value;
          setSelectedStatus(nextStatus);
          if (!withNote) void update(nextStatus);
        }}
      >
        {options.map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
      {withNote && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="form-input flex-1"
            maxLength={500}
            placeholder="Ghi chú nội bộ (không bắt buộc)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <button
            className="button-primary rounded-full"
            disabled={saving}
            type="button"
            onClick={() => void update(selectedStatus, note)}
          >
            {saving ? "Đang lưu…" : "Lưu trạng thái"}
          </button>
        </div>
      )}
    </div>
  );
}
