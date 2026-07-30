import { getDatabase } from "@/db/client";
import { handleUpload } from "@/server/storage/http";
export async function POST(request: Request) {
  return handleUpload(request, await getDatabase(), "PRODUCT_IMAGE");
}
