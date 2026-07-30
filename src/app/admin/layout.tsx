import Link from "next/link";
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="border-b border-pink-100 bg-white">
        <div className="page-shell flex min-h-16 flex-wrap items-center justify-between gap-4">
          <Link
            href="/admin"
            className="font-serif text-xl font-bold text-[var(--pink-dark)]"
          >
            Twinkle Admin
          </Link>
          <nav className="flex flex-wrap gap-4 text-sm font-semibold">
            <Link href="/admin/products">Sản phẩm</Link>
            <Link href="/admin/orders">Đơn hàng</Link>
            <Link href="/admin/chatbot">Chatbot</Link>
            <Link href="/admin/analytics">Phân tích</Link>
            <Link href="/admin/settings">Cấu hình</Link>
            <Link href="/">Xem shop</Link>
          </nav>
        </div>
      </header>
      {children}
    </>
  );
}
