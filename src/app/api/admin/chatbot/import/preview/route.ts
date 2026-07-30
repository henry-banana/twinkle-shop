import { getDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json } from "@/server/auth/http";
import { AuthError } from "@/server/auth/service";
import { previewChatbotImport } from "@/server/chatbot/import";
export async function POST(request: Request) {
  try {
    const db = await getDatabase();
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size > 5_000_000)
      throw new AuthError(
        "VALIDATION_ERROR",
        "File CSV/JSON không hợp lệ.",
        400,
      );
    return json(
      apiSuccess(
        await previewChatbotImport(
          db,
          await getCurrentUser(request, db),
          await file.text(),
          file.type || file.name,
        ),
      ),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
