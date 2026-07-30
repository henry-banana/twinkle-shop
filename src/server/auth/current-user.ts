import type { AuthDatabase, PublicUser } from "./user-repository";
import { AuthError } from "./service";
import { SessionRepository } from "./session-repository";
import { hashSessionToken } from "./session-token";
import { readSessionToken } from "./cookies";

export async function getCurrentUser(
  request: Request,
  db: AuthDatabase,
): Promise<PublicUser | undefined> {
  const token = readSessionToken(request);
  return getCurrentUserByToken(token, db);
}

export async function getCurrentUserByToken(
  token: string | undefined,
  db: AuthDatabase,
): Promise<PublicUser | undefined> {
  if (!token) return undefined;
  const session = await new SessionRepository(db).findValidSession(
    hashSessionToken(token),
  );
  return session?.user;
}

export function requireUser(user: PublicUser | undefined): PublicUser {
  if (!user) {
    throw new AuthError(
      "AUTHENTICATION_REQUIRED",
      "Vui lòng đăng nhập để tiếp tục.",
      401,
    );
  }
  return user;
}

export function requireAdmin(user: PublicUser | undefined): PublicUser {
  const authenticated = requireUser(user);
  if (authenticated.role !== "ADMIN") {
    throw new AuthError(
      "FORBIDDEN",
      "Bạn không có quyền thực hiện thao tác này.",
      403,
    );
  }
  return authenticated;
}
