import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-pink-100 bg-[#fffaf7]/90 backdrop-blur">
      <div className="page-shell flex min-h-16 items-center justify-between gap-5">
        <Link
          href="/"
          className="font-serif text-xl font-bold text-[var(--pink-dark)]"
        >
          Twinkle Heart 🎀
        </Link>
        <nav
          aria-label="Điều hướng chính"
          className="flex items-center gap-4 text-sm font-semibold"
        >
          <Link href="/shop">Cửa hàng</Link>
          <Link href="/cart">Giỏ hàng</Link>
          <Link href="/account">Tài khoản</Link>
        </nav>
      </div>
    </header>
  );
}
