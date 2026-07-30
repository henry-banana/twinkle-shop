import { getDatabase } from "@/db/client";
import { handleAdminSettingsRequest } from "@/server/settings/http";

export async function GET(request: Request) {
  return handleAdminSettingsRequest(request, await getDatabase());
}

export async function PATCH(request: Request) {
  return handleAdminSettingsRequest(request, await getDatabase());
}
