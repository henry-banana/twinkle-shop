import { getDatabase } from "@/db/client";
import { handleAdminOrders } from "@/server/orders/http";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleAdminOrders(request, await getDatabase(), (await params).id);
}
