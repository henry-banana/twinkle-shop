"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ChatbotImportForm() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  async function preview(file?: File) {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/admin/chatbot/import/preview", {
      method: "POST",
      body: form,
    });
    const body = await response.json();
    if (!response.ok)
      return setMessage(body.error?.message ?? "Không thể đọc file.");
    setToken(body.data.token);
    setMessage(
      `${body.data.valid} dòng hợp lệ, ${body.data.invalid} dòng lỗi.`,
    );
  }
  async function confirm() {
    const response = await fetch("/api/admin/chatbot/import/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const body = await response.json();
    setMessage(
      response.ok
        ? `Đã tạo ${body.data.created}, cập nhật ${body.data.updated}, từ chối ${body.data.rejected} nội dung.`
        : (body.error?.message ?? "Không thể nhập."),
    );
    if (response.ok) {
      setToken("");
      router.refresh();
    }
  }
  return (
    <section className="rounded-2xl border border-pink-100 bg-white p-5">
      <h2 className="font-bold">Nhập CSV/JSON</h2>
      <input
        className="mt-3"
        type="file"
        accept=".csv,.json,text/csv,application/json"
        onChange={(event) => preview(event.target.files?.[0])}
      />
      <p className="mt-2 text-sm" role="status">
        {message}
      </p>
      {token && (
        <button className="button-primary mt-3 rounded-full" onClick={confirm}>
          Xác nhận nhập
        </button>
      )}
    </section>
  );
}
