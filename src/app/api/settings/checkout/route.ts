import { getDatabase } from "@/db/client";
import { handleCheckoutSettingsRequest } from "@/server/settings/http";

export async function GET(request: Request) {
  return handleCheckoutSettingsRequest(request, await getDatabase());
}
