import type { PgliteAppDatabase } from "@/db/client";
import { apiFailure, apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";

import { SettingsService } from "./service";

export async function handlePublicSettingsRequest(db: PgliteAppDatabase) {
  try {
    return json(
      apiSuccess({
        settings: await new SettingsService(db).getPublicSettings(),
      }),
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function handleCheckoutSettingsRequest(
  request: Request,
  db: PgliteAppDatabase,
) {
  try {
    const actor = await getCurrentUser(request, db);
    return json(
      apiSuccess({
        settings: await new SettingsService(db).getCheckoutSettings(actor),
      }),
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function handleAdminSettingsRequest(
  request: Request,
  db: PgliteAppDatabase,
) {
  try {
    const actor = await getCurrentUser(request, db);
    const service = new SettingsService(db);
    if (request.method === "GET") {
      return json(
        apiSuccess({ settings: await service.getAdminSettings(actor) }),
      );
    }
    if (request.method === "PATCH") {
      return json(
        apiSuccess({
          settings: await service.update(actor, await readJson(request)),
        }),
      );
    }
    return json(
      apiFailure("METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ."),
      405,
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
