import { getDatabase } from "@/db/client";
import { handleLoginRequest } from "@/server/auth/http";

export async function POST(request: Request) {
  return handleLoginRequest(
    request,
    await getDatabase(),
    process.env.NODE_ENV === "production",
  );
}
