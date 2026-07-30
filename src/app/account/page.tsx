import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getDatabase } from "@/db/client";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import { getCurrentUserByToken } from "@/server/auth/current-user";

export default async function AccountPage() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const user = await getCurrentUserByToken(token, await getDatabase());
  if (!user) redirect("/login?returnTo=/account");

  return (
    <main className="page-shell py-12">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">Tài khoản của bạn</p>
        <h1 className="mt-2 font-serif text-4xl text-stone-900">
          Xin chào, {user.name}
        </h1>
        <div className="mt-8 grid gap-4 border border-pink-200 bg-white p-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <p className="text-sm text-stone-500">Email</p>
            <p className="mt-1 font-medium text-stone-900">{user.email}</p>
          </div>
          <SignOutButton />
        </div>
        {user.role === "ADMIN" && (
          <section className="mt-8 border-t border-pink-200 pt-7">
            <h2 className="font-serif text-2xl text-stone-900">Quản trị</h2>
            <p className="mt-2 text-stone-600">
              Truy cập trang quản trị để quản lý sản phẩm, đơn hàng và cài đặt.
            </p>
            <Link
              className="button-primary mt-4 inline-flex"
              href="/admin"
            >
              Vào trang quản trị
            </Link>
          </section>
        )}
        <section className="mt-8 border-t border-pink-200 pt-7">
          <h2 className="font-serif text-2xl text-stone-900">Đơn hàng</h2>
          <p className="mt-2 text-stone-600">
            Theo dõi trạng thái và xem lại các đơn đã đặt.
          </p>
          <Link
            className="button-primary mt-4 inline-flex"
            href="/account/orders"
          >
            Xem lịch sử đơn hàng
          </Link>
        </section>
      </div>
    </main>
  );
}
