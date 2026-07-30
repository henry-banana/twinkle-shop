import Link from "next/link";
export default async function OrderSuccessPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return (
    <main className="page-shell py-16">
      <div className="mx-auto max-w-xl rounded-[2.5rem] border border-pink-100 bg-white p-10 text-center">
        <div className="text-6xl">🎀</div>
        <h1 className="mt-5 font-serif text-4xl font-bold">
          Đặt hàng thành công!
        </h1>
        <p className="mt-4">
          Mã đơn của bạn là <b>{code}</b>.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Link
            className="button-primary rounded-full"
            href={`/account/orders/${code}`}
          >
            Xem đơn hàng
          </Link>
          <Link className="button-secondary rounded-full" href="/shop">
            Tiếp tục mua
          </Link>
        </div>
      </div>
    </main>
  );
}
