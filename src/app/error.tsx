"use client";

import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application route failed", error.digest ?? error.message);
  }, [error]);

  return (
    <main className="page-shell flex min-h-[60vh] items-center justify-center py-12">
      <section className="max-w-lg rounded-3xl border border-pink-100 bg-white p-8 text-center">
        <p className="eyebrow">Twinkle Heart</p>
        <h1 className="mt-2 font-serif text-3xl font-bold">
          Trang này đang gặp chút trục trặc
        </h1>
        <p className="mt-3 text-stone-600">
          Dữ liệu của bạn vẫn được giữ nguyên. Bạn có thể thử tải lại phần này.
        </p>
        <button
          className="button-primary mt-5 rounded-full"
          type="button"
          onClick={reset}
        >
          Thử lại
        </button>
      </section>
    </main>
  );
}
