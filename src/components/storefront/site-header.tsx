import Link from "next/link";
import { CartLink } from "./cart-link";
import { ContactLink } from "./contact-link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-pink-100 bg-[#fffaf7]/90 backdrop-blur">
      <div className="page-shell flex min-h-16 flex-wrap items-center justify-between gap-3 py-2">
        <Link
          href="/"
          className="font-serif text-xl font-bold text-[var(--pink-dark)]"
        >
          Twinkle Heart 🎀
        </Link>
        <nav
          aria-label="Điều hướng chính"
          className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm font-semibold"
        >
          <Link href="/shop">Cửa hàng</Link>
          <Link href="/#faq">FAQ</Link>
          <ContactLink>Liên hệ</ContactLink>
          <CartLink />
          <Link href="/account">Tài khoản</Link>
        </nav>
      </div>
    </header>
  );
}
