import { getDatabase } from "@/db/client";
import { handleLoginRequest } from "@/server/auth/http";
import { enforceRateLimitPolicy, requestIdentity } from "@/server/rate-limit";
import { errorResponse } from "@/server/auth/http";

export async function POST(request: Request) {
  try {
    const body = (await request
      .clone()
      .json()
      .catch(() => ({}))) as {
      email?: unknown;
    };
    const account =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    enforceRateLimitPolicy("login", `${requestIdentity(request)}:${account}`);
    return handleLoginRequest(
      request,
      await getDatabase(),
      process.env.NODE_ENV === "production",
    );
  } catch (error) {
    return errorResponse(error);
  }
}
