"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { ProductCategory } from "@/db/schema";

export function CategoryManager({
  categories,
}: {
  categories: ProductCategory[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<ProductCategory>();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await fetch(
      editing ? `/api/admin/categories/${editing.id}` : "/api/admin/categories",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          slug: form.get("slug"),
          sortOrder: Number(form.get("sortOrder")),
          isActive: form.get("isActive") === "on",
        }),
      },
    );
    const body = await response.json();
    setMessage(
      response.ok
        ? editing
          ? "Đã cập nhật danh mục."
          : "Đã thêm danh mục."
        : (body.error?.message ?? "Không thể lưu danh mục."),
    );
    if (response.ok) {
      setEditing(undefined);
      formElement.reset();
      router.refresh();
    }
  }

  return (
    <details className="rounded-3xl border border-pink-100 bg-white p-6">
      <summary className="cursor-pointer font-serif text-2xl font-bold">
        Quản lý danh mục
      </summary>
      <form className="mt-5 grid gap-3 md:grid-cols-4" onSubmit={save}>
        <input
          className="form-input"
          key={`name-${editing?.id ?? "new"}`}
          name="name"
          placeholder="Tên danh mục"
          required
          defaultValue={editing?.name}
        />
        <input
          className="form-input"
          key={`slug-${editing?.id ?? "new"}`}
          name="slug"
          placeholder="slug-danh-muc"
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          required
          defaultValue={editing?.slug}
        />
        <input
          className="form-input"
          key={`sort-${editing?.id ?? "new"}`}
          name="sortOrder"
          type="number"
          min={0}
          max={1000}
          defaultValue={editing?.sortOrder ?? categories.length}
        />
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              key={`active-${editing?.id ?? "new"}`}
              name="isActive"
              type="checkbox"
              defaultChecked={editing?.isActive ?? true}
            />
            Hiển thị
          </label>
          <button className="button-primary rounded-full">Lưu</button>
        </div>
      </form>
      {editing && (
        <button
          className="mt-2 text-sm font-bold underline"
          type="button"
          onClick={() => setEditing(undefined)}
        >
          Hủy chỉnh sửa
        </button>
      )}
      <p className="mt-2 text-sm" role="status">
        {message}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            className="button-secondary rounded-full"
            key={category.id}
            type="button"
            onClick={() => setEditing(category)}
          >
            {category.name} {category.isActive ? "" : "(đã ẩn)"}
          </button>
        ))}
      </div>
    </details>
  );
}
