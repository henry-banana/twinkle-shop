import type { ZodError } from "zod";

import type { PgliteAppDatabase } from "@/db/client";
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from "@/lib/validation/auth";

import { hashPassword, verifyPassword } from "./password";
import { SessionRepository } from "./session-repository";
import { createSessionToken, hashSessionToken } from "./session-token";
import { UserRepository, type AuthDatabase } from "./user-repository";

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const INVALID_CREDENTIALS_MESSAGE = "Email hoặc mật khẩu không chính xác.";

type FieldErrors = Record<string, string[]>;

export class AuthError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function validationError(error: ZodError): AuthError {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return new AuthError(
    "VALIDATION_ERROR",
    "Vui lòng kiểm tra lại thông tin.",
    400,
    fieldErrors,
  );
}

export class AuthService {
  private readonly users: UserRepository;
  private readonly sessions: SessionRepository;

  constructor(db: AuthDatabase | PgliteAppDatabase) {
    this.users = new UserRepository(db);
    this.sessions = new SessionRepository(db);
  }

  async register(input: RegisterInput) {
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) throw validationError(parsed.error);

    const existing = await this.users.findByEmail(parsed.data.email);
    if (existing) {
      throw new AuthError(
        "EMAIL_ALREADY_EXISTS",
        "Email này đã được sử dụng.",
        409,
        { email: ["Email này đã được sử dụng."] },
      );
    }

    try {
      const user = await this.users.insertCustomer({
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash: await hashPassword(parsed.data.password),
      });
      return this.createAuthenticatedResult(user);
    } catch (error: unknown) {
      if (String(error).toLowerCase().includes("unique")) {
        throw new AuthError(
          "EMAIL_ALREADY_EXISTS",
          "Email này đã được sử dụng.",
          409,
          { email: ["Email này đã được sử dụng."] },
        );
      }
      throw error;
    }
  }

  async login(input: LoginInput) {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) throw validationError(parsed.error);

    const user = await this.users.findByEmail(parsed.data.email);
    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      throw new AuthError(
        "AUTH_INVALID_CREDENTIALS",
        INVALID_CREDENTIALS_MESSAGE,
        401,
      );
    }

    return this.createAuthenticatedResult({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    });
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.sessions.deleteSession(hashSessionToken(token));
  }

  private async createAuthenticatedResult(
    user: Awaited<ReturnType<UserRepository["insertCustomer"]>>,
  ) {
    const token = createSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    await this.sessions.insertSession(user.id, hashSessionToken(token), expiresAt);
    return { user, token, expiresAt };
  }
}
