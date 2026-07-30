import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page-shell flex min-h-[60vh] items-center justify-center py-12">
      <section className="max-w-lg rounded-3xl border border-pink-100 bg-white p-8 text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-2 font-serif text-3xl font-bold">
          Không tìm thấy trang
        </h1>
        <Link className="button-primary mt-5 rounded-full" href="/">
          Về trang chủ
        </Link>
      </section>
    </main>
  );
}
