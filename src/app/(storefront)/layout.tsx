import { SiteHeader } from "@/components/storefront/site-header";
import { CartProvider } from "@/features/cart/cart-provider";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return <CartProvider><SiteHeader />{children}<footer className="mt-auto border-t border-pink-100 py-8 text-center text-sm text-stone-500">Đồ len thủ công, làm bằng cả trái tim.</footer></CartProvider>;
}
