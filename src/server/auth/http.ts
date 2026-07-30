import type { AuthDatabase } from "./user-repository";
import type { PgliteAppDatabase } from "@/db/client";
import { apiFailure, apiSuccess } from "@/lib/contracts/api";
import {
  recordAnalyticsEvent,
  settleAnalyticsOperation,
} from "@/server/analytics/writer";

import {
  expiredSessionCookie,
  readSessionToken,
  sessionCookie,
} from "./cookies";
import { getCurrentUser } from "./current-user";
import { AuthError, AuthService } from "./service";

export function json(body: unknown, status = 200, cookie?: string): Response {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
  });
  if (cookie) headers.set("set-cookie", cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AuthError(
      "VALIDATION_ERROR",
      "Dữ liệu gửi lên không hợp lệ.",
      400,
    );
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof AuthError) {
    return json(
      apiFailure(error.code, error.message, error.fieldErrors),
      error.status,
    );
  }
  return json(
    apiFailure("INTERNAL_ERROR", "Có lỗi xảy ra. Vui lòng thử lại."),
    500,
  );
}

export async function handleRegisterRequest(
  request: Request,
  db: PgliteAppDatabase,
  secureCookie: boolean,
): Promise<Response> {
  try {
    const result = await new AuthService(db).register(await readJson(request));
    await settleAnalyticsOperation(
      recordAnalyticsEvent(db, {
        eventName: "registration_completed",
        userId: result.user.id,
      }),
    );
    return json(
      apiSuccess({ user: result.user }),
      201,
      sessionCookie(result.token, result.expiresAt, secureCookie),
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function handleLoginRequest(
  request: Request,
  db: PgliteAppDatabase,
  secureCookie: boolean,
): Promise<Response> {
  try {
    const result = await new AuthService(db).login(await readJson(request));
    await settleAnalyticsOperation(
      recordAnalyticsEvent(db, {
        eventName: "login_completed",
        userId: result.user.id,
      }),
    );
    return json(
      apiSuccess({ user: result.user }),
      200,
      sessionCookie(result.token, result.expiresAt, secureCookie),
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function handleLogoutRequest(
  request: Request,
  db: AuthDatabase,
  secureCookie: boolean,
): Promise<Response> {
  try {
    await new AuthService(db).logout(readSessionToken(request));
    return json(
      apiSuccess({ signedOut: true }),
      200,
      expiredSessionCookie(secureCookie),
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function handleSessionRequest(
  request: Request,
  db: AuthDatabase,
): Promise<Response> {
  try {
    const user = await getCurrentUser(request, db);
    return user
      ? json(apiSuccess({ user }))
      : json(
          apiFailure(
            "AUTHENTICATION_REQUIRED",
            "Vui lòng đăng nhập để tiếp tục.",
          ),
          401,
        );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
