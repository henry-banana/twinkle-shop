import { getDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { ChatbotAdminService } from "@/server/chatbot/admin-service";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const db = await getDatabase();
    return json(
      apiSuccess({
        entry: await new ChatbotAdminService(db).update(
          await getCurrentUser(request, db),
          (await params).id,
          await readJson(request),
        ),
      }),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const db = await getDatabase();
    return json(
      apiSuccess(
        await new ChatbotAdminService(db).remove(
          await getCurrentUser(request, db),
          (await params).id,
        ),
      ),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
