import { getDatabase } from "@/db/client";
import { handleLoginRequest } from "@/server/auth/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";
import { errorResponse } from "@/server/auth/http";

export async function POST(request: Request) {
  try {
    enforceRateLimit(`login:${requestIdentity(request)}`, 30, 10 * 60_000);
    return handleLoginRequest(
      request,
      await getDatabase(),
      process.env.NODE_ENV === "production",
    );
  } catch (error) {
    return errorResponse(error);
  }
}
