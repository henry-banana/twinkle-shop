import { getDatabase } from "@/db/client";
import { errorResponse } from "@/server/auth/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";
import { handleUpload } from "@/server/storage/http";
export async function POST(request: Request) {
  try {
    enforceRateLimit(`proof-upload:${requestIdentity(request)}`, 20, 600_000);
    return handleUpload(request, await getDatabase(), "PAYMENT_PROOF");
  } catch (error) {
    return errorResponse(error);
  }
}
