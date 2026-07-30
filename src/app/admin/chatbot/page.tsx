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
          Quản lý qua API admin; các nội dung dưới đây là nguồn trả lời đã
          duyệt.
        </p>
      </div>
      <ChatbotImportForm />
      <div className="space-y-3">
        {entries.map((entry) => (
          <article
            key={entry.id}
            className="rounded-2xl border border-pink-100 bg-white p-5"
          >
            <div className="flex justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-[var(--pink-dark)]">
                  {entry.category} · {entry.intentKey}
                </p>
                <h2 className="mt-1 font-bold">{entry.canonicalQuestion}</h2>
              </div>
              <span>{entry.isActive ? "Đang dùng" : "Đã ẩn"}</span>
            </div>
            <p className="mt-3 text-sm text-stone-600">{entry.answer}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
