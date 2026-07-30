import { getDatabase } from "@/db/client";
import { handleRegisterRequest } from "@/server/auth/http";
import { enforceRateLimitPolicy, requestIdentity } from "@/server/rate-limit";
import { errorResponse } from "@/server/auth/http";

export async function POST(request: Request) {
  try {
    enforceRateLimitPolicy("register", requestIdentity(request));
    return handleRegisterRequest(
      request,
      await getDatabase(),
      process.env.NODE_ENV === "production",
    );
  } catch (error) {
    return errorResponse(error);
  }
}
