import { CartPage } from "@/features/cart/cart-page";
export default function CartRoute() {
  return (
    <main className="page-shell space-y-8 py-12">
      <div>
        <p className="eyebrow">Món bạn đã chọn</p>
        <h1 className="font-serif text-4xl font-bold">Giỏ hàng</h1>
      </div>
      <CartPage />
    </main>
  );
}
