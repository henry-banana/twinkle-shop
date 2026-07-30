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
  async function review(proofAccepted: boolean) {
    setSaving(true);
    await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ proofAccepted }),
    });
    setSaving(false);
    router.refresh();
  }
  return (
    <div className="mt-2 flex flex-wrap gap-2 text-xs">
      <a
        className="font-bold underline"
        href={`/api/assets/${assetId}`}
        target="_blank"
        rel="noreferrer"
      >
        Xem ảnh
      </a>
      <span>{status}</span>
      <button disabled={saving} onClick={() => review(true)}>
        Chấp nhận
      </button>
      <button disabled={saving} onClick={() => review(false)}>
        Từ chối
      </button>
    </div>
  );
}
