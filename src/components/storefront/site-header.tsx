import Link from "next/link";
import { cookies } from "next/headers";
import { CartLink } from "./cart-link";
import { ContactLink } from "./contact-link";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import { getCurrentUserByToken } from "@/server/auth/current-user";

export async function SiteHeader() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const user = await getCurrentUserByToken(token, await getDatabase());
  const isAdmin = user?.role === "ADMIN";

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
          {isAdmin && (
            <Link
              href="/admin"
              className="rounded-full bg-[var(--pink-dark)] px-3 py-1 text-white"
            >
              Quản trị
            </Link>
          )}
          <Link href="/account">Tài khoản</Link>
        </nav>
      </div>
    </header>
  );
}
