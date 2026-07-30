import { getDatabase } from "@/db/client";
import { handleBrowserAnalyticsRequest } from "@/server/analytics/http";
export async function POST(request: Request) {
  return handleBrowserAnalyticsRequest(request, await getDatabase());
}
