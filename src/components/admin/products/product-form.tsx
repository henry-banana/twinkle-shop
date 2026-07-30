"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { ProductCategory, ProductVariant } from "@/db/schema";

type EditableProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  basePrice: number;
  isActive: boolean;
  isBestSeller: boolean;
  availabilityStatus: "AVAILABLE" | "MADE_TO_ORDER" | "OUT_OF_STOCK";
  maxQuantityPerOrder: number;
  variants: ProductVariant[];
};

export function ProductForm({
  categories,
  product,
}: {
  categories: ProductCategory[];
  product?: EditableProduct;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const variants = String(data.get("variants") ?? "")
      .split("\n")
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => ({ name, priceOverride: null, isActive: true }));
    const payload = {
      name: data.get("name"),
      slug: data.get("slug"),
      description: data.get("description"),
      categoryId: data.get("categoryId"),
      basePrice: Number(data.get("basePrice")),
      maxQuantityPerOrder: Number(data.get("maxQuantityPerOrder")),
      availabilityStatus: data.get("availabilityStatus"),
      isActive: data.get("isActive") === "on",
      isBestSeller: data.get("isBestSeller") === "on",
      variants,
    };
    try {
      const response = await fetch(
        product ? `/api/admin/products/${product.id}` : "/api/admin/products",
        {
          method: product ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error?.message ?? "Không thể lưu sản phẩm.");
      const image = data.get("image");
      if (image instanceof File && image.size > 0) {
        const upload = new FormData();
        upload.set("file", image);
        upload.set("productId", body.data.product.id);
        const uploadResponse = await fetch("/api/admin/uploads/product-image", {
          method: "POST",
          body: upload,
        });
        if (!uploadResponse.ok) {
          const uploadBody = await uploadResponse.json();
          throw new Error(
            uploadBody.error?.message ??
              "Sản phẩm đã lưu nhưng ảnh tải lên thất bại.",
          );
        }
      }
      router.push("/admin/products");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Không thể lưu sản phẩm.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="grid max-w-3xl gap-5 rounded-3xl border border-pink-100 bg-white p-6"
    >
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <label>
        <span className="form-label">Tên sản phẩm</span>
        <input
          className="form-input"
          name="name"
          required
          defaultValue={product?.name}
        />
      </label>
      <label>
        <span className="form-label">Slug</span>
        <input
          className="form-input"
          name="slug"
          required
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          defaultValue={product?.slug}
        />
      </label>
      <label>
        <span className="form-label">Mô tả</span>
        <textarea
          className="form-input min-h-28"
          name="description"
          required
          defaultValue={product?.description}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="form-label">Danh mục</span>
          <select
            className="form-input"
            name="categoryId"
            defaultValue={product?.categoryId}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="form-label">Giá (VND)</span>
          <input
            className="form-input"
            name="basePrice"
            type="number"
            min="0"
            required
            defaultValue={product?.basePrice ?? 0}
          />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="form-label">Tình trạng</span>
          <select
            className="form-input"
            name="availabilityStatus"
            defaultValue={product?.availabilityStatus ?? "AVAILABLE"}
          >
            <option value="AVAILABLE">Có sẵn</option>
            <option value="MADE_TO_ORDER">Làm theo yêu cầu</option>
            <option value="OUT_OF_STOCK">Hết hàng</option>
          </select>
        </label>
        <label>
          <span className="form-label">Tối đa mỗi đơn</span>
          <input
            className="form-input"
            name="maxQuantityPerOrder"
            type="number"
            min="1"
            max="99"
            defaultValue={product?.maxQuantityPerOrder ?? 10}
          />
        </label>
      </div>
      <label>
        <span className="form-label">Phiên bản (mỗi dòng một tên)</span>
        <textarea
          className="form-input min-h-28"
          name="variants"
          defaultValue={
            product?.variants.map((variant) => variant.name).join("\n") ??
            "Mặc định"
          }
        />
      </label>
      <label>
        <span className="form-label">Ảnh chính (JPG/PNG/WebP)</span>
        <input
          className="form-input"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
        />
      </label>
      <div className="flex gap-5">
        <label>
          <input
            name="isActive"
            type="checkbox"
            defaultChecked={product?.isActive ?? true}
          />{" "}
          Đang bán
        </label>
        <label>
          <input
            name="isBestSeller"
            type="checkbox"
            defaultChecked={product?.isBestSeller ?? false}
          />{" "}
          Bán chạy
        </label>
      </div>
      <button className="button-primary rounded-full" disabled={saving}>
        {saving ? "Đang lưu…" : "Lưu sản phẩm"}
      </button>
    </form>
  );
}
