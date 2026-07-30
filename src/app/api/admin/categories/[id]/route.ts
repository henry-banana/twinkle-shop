import { getDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { ProductCategoryService } from "@/server/products/category-service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const db = await getDatabase();
    return json(
      apiSuccess({
        category: await new ProductCategoryService(db).update(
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
