import { getDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { ChatbotAdminService } from "@/server/chatbot/admin-service";
export async function GET(request: Request) {
  try {
    const db = await getDatabase();
    return json(
      apiSuccess({
        entries: await new ChatbotAdminService(db).list(
          await getCurrentUser(request, db),
        ),
      }),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    const db = await getDatabase();
    return json(
      apiSuccess({
        entry: await new ChatbotAdminService(db).create(
          await getCurrentUser(request, db),
          await readJson(request),
        ),
      }),
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
