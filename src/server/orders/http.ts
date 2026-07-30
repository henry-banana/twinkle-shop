import type { PgliteAppDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { OrderService } from "./service";

export async function handleOrders(request: Request, db: PgliteAppDatabase) {
  try {
    const actor = await getCurrentUser(request, db);
    const service = new OrderService(db);
    if (request.method === "GET") {
      const url = new URL(request.url);
      const result = await service.listMine(
        actor,
        Number(url.searchParams.get("page") ?? 1),
      );
      return json(
        apiSuccess({
          orders: result.items,
          pagination: {
            page: result.page,
            pageSize: result.pageSize,
            total: result.total,
          },
        }),
      );
    }
    const result = await service.create(actor, await readJson(request));
    return json(apiSuccess(result), result.replayed ? 200 : 201);
  } catch (error) {
    return errorResponse(error);
  }
}
export async function handleOrderDetail(
  request: Request,
  db: PgliteAppDatabase,
  code: string,
) {
  try {
    return json(
      apiSuccess({
        order: await new OrderService(db).getMine(
          await getCurrentUser(request, db),
          code,
        ),
      }),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function handleAdminOrders(
  request: Request,
  db: PgliteAppDatabase,
  id?: string,
) {
  try {
    const actor = await getCurrentUser(request, db);
    const service = new OrderService(db);
    if (!id) {
      const url = new URL(request.url);
      return json(
        apiSuccess(
          await service.listAdmin(actor, {
            q: url.searchParams.get("q") ?? undefined,
            status: url.searchParams.get("status") ?? undefined,
            paymentMethod: url.searchParams.get("paymentMethod") ?? undefined,
            page: Number(url.searchParams.get("page") ?? 1),
          }),
        ),
      );
    }
    const body = (await readJson(request)) as {
      status?: unknown;
      proofAccepted?: unknown;
      note?: unknown;
    };
    if (typeof body.proofAccepted === "boolean") {
      return json(
        apiSuccess({
          order: await service.reviewPaymentProof(
            actor,
            id,
            body.proofAccepted,
            typeof body.note === "string" ? body.note : undefined,
          ),
        }),
      );
    }
    return json(
      apiSuccess({
        order: await service.updateStatus(
          actor,
          id,
          body.status,
          typeof body.note === "string" ? body.note : undefined,
        ),
      }),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
