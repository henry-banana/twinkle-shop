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
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function AdminChatbotPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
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
  const page = Math.max(Number((await searchParams).page ?? 1) || 1, 1);
  const entries = await new ChatbotAdminService(db).list(user, { page });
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
      <nav
        aria-label="Phân trang nội dung chatbot"
        className="flex justify-between"
      >
        {page > 1 ? (
          <Link
            className="button-secondary rounded-full"
            href={`/admin/chatbot?page=${page - 1}`}
          >
            Trang trước
          </Link>
        ) : (
          <span />
        )}
        {entries.length === 20 && (
          <Link
            className="button-secondary rounded-full"
            href={`/admin/chatbot?page=${page + 1}`}
          >
            Trang sau
          </Link>
        )}
      </nav>
    </main>
  );
}
