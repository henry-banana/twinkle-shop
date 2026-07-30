import { getDatabase } from "@/db/client";
import { handleRegisterRequest } from "@/server/auth/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";
import { errorResponse } from "@/server/auth/http";

export async function POST(request: Request) {
  try {
    enforceRateLimit(`register:${requestIdentity(request)}`, 20, 10 * 60_000);
    return handleRegisterRequest(
      request,
      await getDatabase(),
      process.env.NODE_ENV === "production",
    );
  } catch (error) {
    return errorResponse(error);
  }
}
