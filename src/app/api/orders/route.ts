import { getDatabase } from "@/db/client";
import { handleOrders } from "@/server/orders/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";
export async function GET(request: Request) {
  return handleOrders(request, await getDatabase());
}
export async function POST(request: Request) {
  enforceRateLimit(`orders:${requestIdentity(request)}`, 20, 10 * 60_000);
  return handleOrders(request, await getDatabase());
}
