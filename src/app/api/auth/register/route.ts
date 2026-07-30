import { getDatabase } from "@/db/client";
import { handleRegisterRequest } from "@/server/auth/http";

export async function POST(request: Request) {
  return handleRegisterRequest(
    request,
    await getDatabase(),
    process.env.NODE_ENV === "production",
  );
}
