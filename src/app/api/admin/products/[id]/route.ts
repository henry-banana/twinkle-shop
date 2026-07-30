import { getDatabase } from "@/db/client";
import { handleProductItem } from "@/server/products/http";
import { OrderProductReferenceChecker } from "@/server/orders/service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const db = await getDatabase();
  return handleProductItem(
    request,
    db,
    (await params).id,
    new OrderProductReferenceChecker(db),
  );
}
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const db = await getDatabase();
  return handleProductItem(
    request,
    db,
    (await params).id,
    new OrderProductReferenceChecker(db),
  );
}
