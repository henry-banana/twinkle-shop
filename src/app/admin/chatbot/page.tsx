import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "@/db/client";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookies";
import {
  getCurrentUserByToken,
  requireAdmin,
} from "@/server/auth/current-user";
import { ChatbotAdminService } from "@/server/chatbot/admin-service";
import { ChatbotImportForm } from "@/components/admin/chatbot/import-form";
import { ChatbotEntriesManager } from "@/components/admin/chatbot/entries-manager";
export const dynamic = "force-dynamic";
export default async function AdminChatbotPage() {
  const db = await getDatabase();
  const user = await getCurrentUserByToken(
    (await cookies()).get(SESSION_COOKIE_NAME)?.value,
    db,
  );
  try {
    requireAdmin(user);
  } catch {
    redirect("/login?returnTo=/admin/chatbot");
  }
  const entries = await new ChatbotAdminService(db).list(user);
  return (
    <main className="page-shell space-y-7 py-12">
      <div>
        <p className="eyebrow">Quản trị</p>
        <h1 className="font-serif text-4xl font-bold">Kiến thức chatbot</h1>
        <p className="mt-2 text-stone-600">
          Tạo, kiểm thử và nhập hàng loạt các câu trả lời đã duyệt.
        </p>
      </div>
      <ChatbotImportForm />
      <ChatbotEntriesManager entries={entries} />
    </main>
  );
}
