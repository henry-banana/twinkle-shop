import type { PgliteAppDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { ProductRepository } from "./repository";
import { ProductService, type ProductReferenceChecker } from "./service";

export async function handleProductsCollection(
  request: Request,
  db: PgliteAppDatabase,
) {
  try {
    const actor = await getCurrentUser(request, db);
    if (request.method === "GET") {
      const { requireAdmin } = await import("@/server/auth/current-user");
      requireAdmin(actor);
      return json(
        apiSuccess({
          products: await new ProductRepository(db).listAdminProducts(),
        }),
      );
    }
    const product = await new ProductService(db).create(
      actor,
      await readJson(request),
    );
    return json(apiSuccess({ product }), 201);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleProductItem(
  request: Request,
  db: PgliteAppDatabase,
  id: string,
  references?: ProductReferenceChecker,
) {
  try {
    const actor = await getCurrentUser(request, db);
    const service = new ProductService(db, references);
    if (request.method === "PATCH") {
      const body = await readJson(request);
      if (
        typeof body === "object" &&
        body !== null &&
        "action" in body &&
        body.action === "deactivate"
      ) {
        return json(
          apiSuccess({ product: await service.deactivate(actor, id) }),
        );
      }
      return json(
        apiSuccess({ product: await service.update(actor, id, body) }),
      );
    }
    return json(apiSuccess(await service.remove(actor, id)));
  } catch (error) {
    return errorResponse(error);
  }
}
