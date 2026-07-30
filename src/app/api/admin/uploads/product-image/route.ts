import { getDatabase } from "@/db/client";
import { errorResponse } from "@/server/auth/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";
import { handleUpload } from "@/server/storage/http";

// Vercel: tăng timeout cho upload ảnh qua Google Drive
export const maxDuration = 100;

export async function POST(request: Request) {
  try {
    enforceRateLimit(`product-upload:${requestIdentity(request)}`, 50, 600_000);
    return handleUpload(request, await getDatabase(), "PRODUCT_IMAGE");
  } catch (error) {
    return errorResponse(error);
  }
}
