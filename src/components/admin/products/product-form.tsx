"use client";

import { useRouter } from "next/navigation";
import { useState, useRef, type FormEvent } from "react";
import type { ProductCategory, ProductVariant } from "@/db/schema";
import { ProductImageManager } from "./product-image-manager";

/** Convert tiếng Việt có dấu → slug ascii */
function toSlug(text: string, suffix: string): string {
  const base = text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s]+/g, "-")
    .replace(/-+/g, "-");
  return base ? `${base}-${suffix}` : "";
}

/** Tạo suffix 4 ký tự hex ngẫu nhiên, cố định trong suốt lifetime của form */
function makeSlugSuffix(): string {
  return Math.floor(Math.random() * 0xffff).toString(16).padStart(4, "0");
}

type VariantDraft = Pick<
  ProductVariant,
  "name" | "priceOverride" | "isActive"
> & { key: string; id?: string };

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
  images: Array<{
    id: string;
    imageAssetId: string;
    variantId: string | null;
    altText: string | null;
    isPrimary: boolean;
    sortOrder: number;
  }>;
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
  const [slug, setSlug] = useState(product?.slug ?? "");
  const slugEditedManually = useRef(!!product); // edit mode: kông ghi đè slug
  const slugSuffix = useRef(makeSlugSuffix()); // cố định trong lifetime của form
  const [uploadProgress, setUploadProgress] = useState<
    Array<{ name: string; status: "uploading" | "done" | "error" }>
  >([]);
  const [variants, setVariants] = useState<VariantDraft[]>(
    () =>
      product?.variants.map(({ id, name, priceOverride, isActive }) => ({
        key: id,
        id,
        name,
        priceOverride,
        isActive,
      })) ?? [],
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const data = new FormData(event.currentTarget);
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
      variants: variants.map((variant) => ({
        id: variant.id,
        name: variant.name.trim(),
        priceOverride: variant.priceOverride,
        isActive: variant.isActive,
      })),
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
      const images = data
        .getAll("images")
        .filter(
          (image): image is File => image instanceof File && image.size > 0,
        );
      if (images.length > 0) {
        setUploadProgress(
          images.map((img) => ({ name: (img as File).name, status: "uploading" as const })),
        );
      }
      for (const [index, image] of images.entries()) {
        const upload = new FormData();
        upload.set("file", image);
        upload.set("productId", body.data.product.id);
        upload.set("sortOrder", String((product?.images.length ?? 0) + index));
        upload.set("altText", `${payload.name} - ảnh ${index + 1}`);
        upload.set(
          "isPrimary",
          String(
            index === 0 && (!product || data.get("replacePrimary") === "on"),
          ),
        );
        const uploadResponse = await fetch("/api/admin/uploads/product-image", {
          method: "POST",
          body: upload,
        });
        const newStatus = uploadResponse.ok ? "done" : "error";
        setUploadProgress((prev) =>
          prev.map((item, i) => (i === index ? { ...item, status: newStatus } : item)),
        );
        if (!uploadResponse.ok) {
          const uploadBody = await uploadResponse.json();
          throw new Error(
            uploadBody.error?.message ??
              "Sản phẩm đã lưu nhưng có ảnh tải lên thất bại.",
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
      setUploadProgress([]);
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
          onChange={(e) => {
              if (!slugEditedManually.current) {
                setSlug(toSlug(e.target.value, slugSuffix.current));
              }
            }}
        />
      </label>
      <label>
        <span className="form-label">
          Slug
          {!product && (
            <span className="ml-2 text-xs font-normal text-stone-400">
              (tự điền từ tên, có thể sửa thủ công)
            </span>
          )}
        </span>
        <input
          className="form-input"
          name="slug"
          required
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          value={slug}
          onChange={(e) => {
            slugEditedManually.current = true;
            setSlug(e.target.value);
          }}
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
      <fieldset className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <legend className="form-label">Phiên bản</legend>
          <button
            className="button-secondary rounded-full"
            type="button"
            onClick={() =>
              setVariants((current) => [
                ...current,
                {
                  key: crypto.randomUUID(),
                  name: "",
                  priceOverride: null,
                  isActive: true,
                },
              ])
            }
          >
            Thêm phiên bản
          </button>
        </div>
        {variants.length === 0 && (
          <p className="text-sm text-stone-600">Sản phẩm không có phiên bản.</p>
        )}
        {variants.map((variant, index) => (
          <div
            className="grid gap-3 rounded-2xl bg-pink-50 p-4 md:grid-cols-[1fr_12rem_auto_auto]"
            key={variant.key}
          >
            <input
              aria-label={`Tên phiên bản ${index + 1}`}
              className="form-input"
              placeholder="Tên phiên bản"
              required
              value={variant.name}
              onChange={(event) =>
                setVariants((current) =>
                  current.map((item) =>
                    item.key === variant.key
                      ? { ...item, name: event.target.value }
                      : item,
                  ),
                )
              }
            />
            <input
              aria-label={`Giá riêng phiên bản ${index + 1}`}
              className="form-input"
              min={0}
              placeholder="Giá riêng"
              type="number"
              value={variant.priceOverride ?? ""}
              onChange={(event) =>
                setVariants((current) =>
                  current.map((item) =>
                    item.key === variant.key
                      ? {
                          ...item,
                          priceOverride: event.target.value
                            ? Number(event.target.value)
                            : null,
                        }
                      : item,
                  ),
                )
              }
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={variant.isActive}
                onChange={(event) =>
                  setVariants((current) =>
                    current.map((item) =>
                      item.key === variant.key
                        ? { ...item, isActive: event.target.checked }
                        : item,
                    ),
                  )
                }
              />
              Đang dùng
            </label>
            <button
              className="text-sm font-bold text-red-700"
              type="button"
              onClick={() =>
                setVariants((current) =>
                  current.filter((item) => item.key !== variant.key),
                )
              }
            >
              Bỏ
            </button>
          </div>
        ))}
      </fieldset>
      <label>
        <span className="form-label">Ảnh sản phẩm (JPG/PNG/WebP)</span>
        <input
          className="form-input"
          name="images"
          type="file"
          multiple
          accept="image/*"
        />
      </label>
      {product && (
        <label className="flex items-center gap-2 text-sm">
          <input name="replacePrimary" type="checkbox" />
          Dùng ảnh đầu tiên vừa chọn làm ảnh chính
        </label>
      )}
      {product && (
        <ProductImageManager
          productId={product.id}
          images={product.images}
          variants={product.variants}
        />
      )}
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
      {uploadProgress.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-pink-100 bg-pink-50 p-4">
          <p className="text-sm font-semibold text-stone-700">Đang tải ảnh lên…</p>
          {uploadProgress.map((item, i) => (
            <div key={i} className="flex items-center gap-3">
              <span
                className={[
                  "text-lg leading-none",
                  item.status === "done"
                    ? "text-green-600"
                    : item.status === "error"
                      ? "text-red-600"
                      : "animate-pulse text-stone-400",
                ].join(" ")}
              >
                {item.status === "done" ? "✓" : item.status === "error" ? "✗" : "◌"}
              </span>
              <div className="flex-1">
                <p className="truncate text-sm text-stone-700">{item.name}</p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-pink-200">
                  <div
                    className={[
                      "h-full rounded-full transition-all duration-500",
                      item.status === "done"
                        ? "w-full bg-green-500"
                        : item.status === "error"
                          ? "w-full bg-red-500"
                          : "animate-[progress_1.5s_ease-in-out_infinite] bg-[var(--pink-dark)] w-2/3",
                    ].join(" ")}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <button className="button-primary rounded-full" disabled={saving}>
        {saving
          ? uploadProgress.length > 0
            ? `Đang tải ảnh (${uploadProgress.filter((p) => p.status === "done").length}/${uploadProgress.length})…`
            : "Đang lưu…"
          : "Lưu sản phẩm"}
      </button>
    </form>
  );
}
