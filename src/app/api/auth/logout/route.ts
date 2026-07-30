import { getDatabase } from "@/db/client";
import { handleLogoutRequest } from "@/server/auth/http";

export async function POST(request: Request) {
  return handleLogoutRequest(
    request,
    await getDatabase(),
    process.env.NODE_ENV === "production",
  );
}
