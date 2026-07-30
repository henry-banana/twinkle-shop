import { getDatabase } from "@/db/client";
import { handlePublicSettingsRequest } from "@/server/settings/http";

export async function GET() {
  return handlePublicSettingsRequest(await getDatabase());
}
