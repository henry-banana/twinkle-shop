"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ProofReview({
  orderId,
  assetId,
  status,
}: {
  orderId: string;
  assetId: string;
  status: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  async function review(proofAccepted: boolean) {
    setSaving(true);
    await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ proofAccepted, note }),
    });
    setSaving(false);
    router.refresh();
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      <a
        className="font-bold underline"
        href={`/api/assets/${assetId}`}
        target="_blank"
        rel="noreferrer"
      >
        Xem ảnh
      </a>
      <span>{status}</span>
      <input
        aria-label="Ghi chú duyệt ảnh"
        className="form-input min-w-48"
        maxLength={500}
        placeholder="Ghi chú duyệt ảnh"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <button disabled={saving} onClick={() => review(true)}>
        Chấp nhận
      </button>
      <button disabled={saving} onClick={() => review(false)}>
        Từ chối
      </button>
    </div>
  );
}
