import { getDatabase } from "@/db/client";
import { handleSessionRequest } from "@/server/auth/http";

export async function GET(request: Request) {
  return handleSessionRequest(request, await getDatabase());
}
