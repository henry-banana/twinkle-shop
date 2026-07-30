import { getDatabase } from "@/db/client";
import { handleOrderDetail } from "@/server/orders/http";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  return handleOrderDetail(request, await getDatabase(), (await params).code);
}
