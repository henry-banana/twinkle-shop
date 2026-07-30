import { getDatabase } from "@/db/client";
import { handleAssetRead, handleAssetRemove } from "@/server/storage/http";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleAssetRead(request, await getDatabase(), (await params).id);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleAssetRemove(request, await getDatabase(), (await params).id);
}
