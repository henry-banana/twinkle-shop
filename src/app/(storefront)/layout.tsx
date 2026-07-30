import { SiteHeader } from "@/components/storefront/site-header";
import { CartProvider } from "@/features/cart/cart-provider";
import { ChatWidget } from "@/components/chatbot/chat-widget";
import { PageTracker } from "@/features/analytics/page-tracker";
import { StorefrontFooter } from "@/components/storefront/storefront-footer";

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CartProvider>
      <PageTracker />
      <SiteHeader />
      {children}
      <StorefrontFooter />
      <ChatWidget />
    </CartProvider>
  );
}
