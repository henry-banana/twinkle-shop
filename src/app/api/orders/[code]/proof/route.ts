import { getDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { OrderService } from "@/server/orders/service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const db = await getDatabase();
    return json(
      apiSuccess({
        order: await new OrderService(db).replacePaymentProof(
          await getCurrentUser(request, db),
          (await params).code,
          await readJson(request),
        ),
      }),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
