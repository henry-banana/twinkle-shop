"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

type ProductImage = {
  id: string;
  imageAssetId: string;
  variantId: string | null;
  altText: string | null;
  isPrimary: boolean;
  sortOrder: number;
};

function ImageRow({
  productId,
  image,
  variants,
}: {
  productId: string;
  image: ProductImage;
  variants: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [altText, setAltText] = useState(image.altText ?? "Ảnh sản phẩm");
  const [sortOrder, setSortOrder] = useState(image.sortOrder);
  const [variantId, setVariantId] = useState(image.variantId ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function update(isPrimary = image.isPrimary) {
    setSaving(true);
    const response = await fetch(
      `/api/admin/products/${productId}/images/${image.id}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          altText,
          sortOrder,
          isPrimary,
          variantId: variantId || null,
        }),
      },
    );
    const body = await response.json();
    setSaving(false);
    setMessage(response.ok ? "Đã lưu ảnh." : body.error?.message);
    if (response.ok) router.refresh();
  }

  async function remove() {
    if (!window.confirm("Xóa ảnh này khỏi sản phẩm?")) return;
    setSaving(true);
    const response = await fetch(
      `/api/admin/products/${productId}/images/${image.id}`,
      { method: "DELETE" },
    );
    const body = await response.json();
    setSaving(false);
    setMessage(response.ok ? "Đã xóa ảnh." : body.error?.message);
    if (response.ok) router.refresh();
  }

  return (
    <div className="grid gap-3 rounded-2xl bg-pink-50 p-4 md:grid-cols-[6rem_1fr_10rem_8rem_auto]">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-white">
        <Image
          alt={altText}
          className="object-cover"
          fill
          src={`/api/assets/${image.imageAssetId}`}
          unoptimized
        />
      </div>
      <label className="text-sm font-bold">
        Mô tả ảnh
        <input
          className="form-input mt-1"
          maxLength={255}
          value={altText}
          onChange={(event) => setAltText(event.target.value)}
        />
      </label>
      <label className="text-sm font-bold">
        Phiên bản
        <select
          className="form-input mt-1"
          value={variantId}
          onChange={(event) => setVariantId(event.target.value)}
        >
          <option value="">Dùng chung</option>
          {variants.map((variant) => (
            <option key={variant.id} value={variant.id}>
              {variant.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold">
        Thứ tự
        <input
          className="form-input mt-1"
          min={0}
          max={1000}
          type="number"
          value={sortOrder}
          onChange={(event) => setSortOrder(Number(event.target.value))}
        />
      </label>
      <div className="flex flex-col items-start justify-center gap-2 text-sm">
        <button
          className="font-bold underline"
          disabled={saving}
          type="button"
          onClick={() => void update()}
        >
          Lưu
        </button>
        {!image.isPrimary && (
          <button
            className="font-bold underline"
            disabled={saving}
            type="button"
            onClick={() => void update(true)}
          >
            Đặt làm ảnh chính
          </button>
        )}
        {image.isPrimary && <span>Ảnh chính</span>}
        <button
          className="font-bold text-red-700"
          disabled={saving}
          type="button"
          onClick={() => void remove()}
        >
          Xóa
        </button>
        <span role="status">{message}</span>
      </div>
    </div>
  );
}

export function ProductImageManager({
  productId,
  images,
  variants,
}: {
  productId: string;
  images: ProductImage[];
  variants: Array<{ id: string; name: string }>;
}) {
  if (images.length === 0) return null;
  return (
    <fieldset className="space-y-3">
      <legend className="form-label">Ảnh hiện có</legend>
      {images.map((image) => (
        <ImageRow
          image={image}
          key={image.id}
          productId={productId}
          variants={variants}
        />
      ))}
    </fieldset>
  );
}
