import { getDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { confirmChatbotImport } from "@/server/chatbot/import";
export async function POST(request: Request) {
  try {
    const db = await getDatabase();
    const body = (await readJson(request)) as { token?: string };
    return json(
      apiSuccess(
        await confirmChatbotImport(
          db,
          await getCurrentUser(request, db),
          body.token ?? "",
        ),
      ),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
