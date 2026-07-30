import Link from "next/link";
import { getDatabase } from "@/db/client";
import { ProductGrid } from "@/components/storefront/product-grid";
import { ProductRepository } from "@/server/products/repository";
import { SettingsService } from "@/server/settings/service";
import { HashScrollRestorer } from "@/components/storefront/hash-scroll-restorer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await getDatabase();
  const [products, settings] = await Promise.all([
    new ProductRepository(db).listPublicProducts({ bestseller: true }),
    new SettingsService(db).getPublicSettings(),
  ]);
  return (
    <main>
      <section className="page-shell grid min-h-[32rem] items-center gap-10 py-16 md:grid-cols-[1.15fr_.85fr]">
        <div className="space-y-6">
          <p className="eyebrow">Đan tay tại Việt Nam</p>
          <h1 className="max-w-3xl font-serif text-5xl font-bold leading-tight text-stone-800 md:text-7xl">
            Một chút ấm áp,{" "}
            <span className="text-[var(--pink-dark)]">móc bằng trái tim.</span>
          </h1>
          <p className="max-w-xl text-lg leading-8 text-stone-600">
            Những món đồ len nhỏ xinh dành cho ngày thường thêm dịu dàng và
            những món quà được nhớ thật lâu.
          </p>
          <Link
            href="/shop"
            className="button-primary inline-flex rounded-full"
          >
            Khám phá cửa hàng
          </Link>
        </div>
        <div className="flex aspect-square items-center justify-center rounded-[4rem] bg-gradient-to-br from-pink-100 via-white to-purple-100 text-8xl shadow-xl">
          🧶🎀
        </div>
      </section>
      <section className="page-shell space-y-8 py-16">
        <div>
          <p className="eyebrow">Khách thương chọn nhiều</p>
          <h2 className="mt-2 font-serif text-3xl font-bold">
            Sản phẩm bán chạy
          </h2>
        </div>
        <ProductGrid
          products={products}
          emptyMessage="Chưa có sản phẩm bán chạy."
        />
      </section>
      <section className="page-shell grid gap-8 py-16 md:grid-cols-2">
        <div className="rounded-3xl bg-pink-50 p-8">
          <p className="eyebrow">Câu chuyện Twinkle Heart</p>
          <h2 className="mt-2 font-serif text-3xl font-bold">
            Mỗi món len là một món quà có thời gian ở trong đó.
          </h2>
          <p className="mt-4 leading-7 text-stone-600">
            Twinkle Heart làm từng sản phẩm thủ công tại Việt Nam, ưu tiên những
            thiết kế nhỏ xinh, bền và có thể điều chỉnh theo người nhận.
          </p>
        </div>
        <div
          className="scroll-mt-24 space-y-5 rounded-3xl border border-pink-100 bg-white p-8"
          id="faq"
        >
          <p className="eyebrow">FAQ</p>
          <h2 className="font-serif text-3xl font-bold">Câu hỏi thường gặp</h2>
          <details className="border-b border-pink-100 pb-4">
            <summary className="cursor-pointer font-bold">
              Shop có nhận làm theo yêu cầu?
            </summary>
            <p className="mt-2 text-stone-600">
              Có, với các sản phẩm mang trạng thái “Làm theo yêu cầu”. Hãy liên
              hệ để chốt màu và thời gian.
            </p>
          </details>
          <details className="border-b border-pink-100 pb-4">
            <summary className="cursor-pointer font-bold">
              Shop giao hàng và nhận tại cửa hàng thế nào?
            </summary>
            <p className="mt-2 text-stone-600">
              Bạn có thể nhận tại cửa hàng, giao nội thành hoặc giao đi tỉnh.
              Phí và địa chỉ nhận hiện hành được hiển thị ở bước thanh toán.
            </p>
          </details>
          <details className="border-b border-pink-100 pb-4">
            <summary className="cursor-pointer font-bold">
              Shop hỗ trợ thanh toán thế nào?
            </summary>
            <p className="mt-2 text-stone-600">
              Shop hỗ trợ COD và chuyển khoản. Nếu chuyển khoản, bạn tải ảnh xác
              nhận ngay trong bước thanh toán để shop kiểm tra.
            </p>
          </details>
          <details className="border-b border-pink-100 pb-4">
            <summary className="cursor-pointer font-bold">
              Sản phẩm thủ công cần bao lâu để hoàn thiện?
            </summary>
            <p className="mt-2 text-stone-600">
              Thời gian phụ thuộc mẫu và số lượng. Với sản phẩm làm theo yêu
              cầu, shop sẽ xác nhận lịch hoàn thiện trước khi bắt đầu.
            </p>
          </details>
          <details>
            <summary className="cursor-pointer font-bold">
              Mình muốn đổi màu hoặc đặt mẫu riêng thì làm sao?
            </summary>
            <p className="mt-2 text-stone-600">
              Nhắn Twinkle Heart qua Instagram để trao đổi màu, kích thước và
              mẫu mong muốn trước khi đặt hàng.
            </p>
          </details>
        </div>
      </section>
      <section className="page-shell scroll-mt-24 pb-20" id="contact">
        <div className="grid items-center gap-6 rounded-3xl bg-[var(--pink-dark)] p-8 text-white md:grid-cols-[1fr_auto]">
          <div>
            <p className="eyebrow text-pink-100">Liên hệ</p>
            <h2 className="mt-2 font-serif text-3xl font-bold">
              Cần một mẫu riêng?
            </h2>
            <p className="mt-3">
              Nhắn Twinkle Heart để trao đổi màu, kích thước và thời gian hoàn
              thiện. Shop sẽ phản hồi trước khi bắt đầu làm sản phẩm.
            </p>
          </div>
          <a
            className="button-secondary inline-flex rounded-full border-white bg-white px-6 text-center"
            href={settings.instagram_url}
            target="_blank"
            rel="noreferrer"
          >
            Nhắn qua Instagram
          </a>
        </div>
      </section>
      <HashScrollRestorer />
    </main>
  );
}
