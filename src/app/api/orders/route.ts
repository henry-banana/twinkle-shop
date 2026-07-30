import { getDatabase } from "@/db/client";
import { handleOrders } from "@/server/orders/http";
export async function GET(request: Request) {
  return handleOrders(request, await getDatabase());
}
export async function POST(request: Request) {
  return handleOrders(request, await getDatabase());
}
