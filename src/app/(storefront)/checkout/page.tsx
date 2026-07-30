import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "@/db/client";
import { CheckoutForm } from "@/features/checkout/checkout-form";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import { getCurrentUserByToken } from "@/server/auth/current-user";
import { SettingsService } from "@/server/settings/service";
export const dynamic = "force-dynamic";
export default async function CheckoutPage() {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  if (!user) redirect("/login?returnTo=/checkout");
  const settings = await new SettingsService(db).getCheckoutSettings(user);
  return (
    <main className="page-shell space-y-8 py-12">
      <div>
        <p className="eyebrow">Gần xong rồi</p>
        <h1 className="font-serif text-4xl font-bold">Thanh toán</h1>
      </div>
      <CheckoutForm user={user} settings={settings} />
    </main>
  );
}
