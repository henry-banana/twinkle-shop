"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ProofReplacementForm({ code }: { code: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File>();
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function replace() {
    if (!file || saving) return;
    setSaving(true);
    setMessage("Đang tải ảnh mới…");
    let uploadedAssetId: string | undefined;
    try {
      const form = new FormData();
      form.set("file", file);
      const uploadResponse = await fetch("/api/uploads/payment-proof", {
        method: "POST",
        body: form,
      });
      const uploadBody = await uploadResponse.json();
      if (!uploadResponse.ok)
        throw new Error(uploadBody.error?.message ?? "Không thể tải ảnh.");
      uploadedAssetId = uploadBody.data.asset.id;
      const response = await fetch(`/api/orders/${code}/proof`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          paymentProofAssetId: uploadedAssetId,
        }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error?.message ?? "Không thể thay ảnh.");
      setMessage("Đã gửi ảnh mới để cửa hàng kiểm tra.");
      setFile(undefined);
      router.refresh();
    } catch (error) {
      if (uploadedAssetId)
        void fetch(`/api/assets/${uploadedAssetId}`, { method: "DELETE" });
      setMessage(error instanceof Error ? error.message : "Có lỗi xảy ra.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-5 rounded-2xl bg-pink-50 p-4">
      <h2 className="font-bold">Ảnh thanh toán đã bị từ chối</h2>
      <p className="mt-1 text-sm text-stone-600">
        Chọn ảnh JPG, PNG hoặc WebP mới để cửa hàng duyệt lại.
      </p>
      <input
        className="mt-3 block text-sm"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={saving}
        onChange={(event) => setFile(event.target.files?.[0])}
      />
      <button
        className="button-primary mt-3 rounded-full"
        type="button"
        disabled={!file || saving}
        onClick={() => void replace()}
      >
        {saving ? "Đang gửi…" : "Gửi ảnh mới"}
      </button>
      <p className="mt-2 text-sm" role="status">
        {message}
      </p>
    </section>
  );
}
