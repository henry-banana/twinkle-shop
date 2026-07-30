import { getDatabase } from "@/db/client";
import { handleAssetRead } from "@/server/storage/http";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleAssetRead(request, await getDatabase(), (await params).id);
}
