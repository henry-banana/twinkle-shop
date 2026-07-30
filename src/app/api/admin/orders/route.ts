import { getDatabase } from "@/db/client";
import { handleAdminOrders } from "@/server/orders/http";
export async function GET(request: Request) {
  return handleAdminOrders(request, await getDatabase());
}
