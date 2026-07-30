import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/admin/settings/settings-form";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import { getCurrentUserByToken } from "@/server/auth/current-user";
import { SettingsService } from "@/server/settings/service";
export const dynamic = "force-dynamic";
export default async function AdminSettingsPage() {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  if (!user) redirect("/login?returnTo=/admin/settings");
  const settings = await new SettingsService(db).getAdminSettings(user);
  return (
    <main className="page-shell space-y-7 py-12">
      <div>
        <p className="eyebrow">Quản trị</p>
        <h1 className="font-serif text-4xl font-bold">Cấu hình shop</h1>
      </div>
      <SettingsForm settings={settings} />
    </main>
  );
}
