import { getDatabase } from "@/db/client";
import { handleOrders } from "@/server/orders/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";
import { errorResponse } from "@/server/auth/http";
export async function GET(request: Request) {
  return handleOrders(request, await getDatabase());
}
export async function POST(request: Request) {
  try {
    enforceRateLimit(`orders:${requestIdentity(request)}`, 20, 10 * 60_000);
    return handleOrders(request, await getDatabase());
  } catch (error) {
    return errorResponse(error);
  }
}
