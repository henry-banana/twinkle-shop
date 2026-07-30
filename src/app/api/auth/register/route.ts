import { getDatabase } from "@/db/client";
import { handleRegisterRequest } from "@/server/auth/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";

export async function POST(request: Request) {
  enforceRateLimit(`register:${requestIdentity(request)}`, 20, 10 * 60_000);
  return handleRegisterRequest(
    request,
    await getDatabase(),
    process.env.NODE_ENV === "production",
  );
}
