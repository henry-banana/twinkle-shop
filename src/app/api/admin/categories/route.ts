import { getDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { ProductCategoryService } from "@/server/products/category-service";

export async function GET(request: Request) {
  try {
    const db = await getDatabase();
    return json(
      apiSuccess({
        categories: await new ProductCategoryService(db).list(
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
        category: await new ProductCategoryService(db).create(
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
