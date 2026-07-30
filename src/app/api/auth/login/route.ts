import { getDatabase } from "@/db/client";
import { handleLoginRequest } from "@/server/auth/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";

export async function POST(request: Request) {
  enforceRateLimit(`login:${requestIdentity(request)}`, 30, 10 * 60_000);
  return handleLoginRequest(
    request,
    await getDatabase(),
    process.env.NODE_ENV === "production",
  );
}
