import { getDatabase } from "@/db/client";
import { handleProductItem } from "@/server/products/http";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleProductItem(request, await getDatabase(), (await params).id);
}
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleProductItem(request, await getDatabase(), (await params).id);
}
