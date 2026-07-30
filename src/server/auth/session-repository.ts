import { and, eq, gt } from "drizzle-orm";

import { sessions, users } from "@/db/schema";

import type { AuthDatabase, PublicUser } from "./user-repository";

export type AuthenticatedSession = {
  id: string;
  userId: string;
  expiresAt: Date;
  user: PublicUser;
};

export class SessionRepository {
  constructor(private readonly db: AuthDatabase) {}

  async insertSession(userId: string, tokenHash: string, expiresAt: Date) {
    const [session] = await this.db
      .insert(sessions)
      .values({ userId, tokenHash, expiresAt })
      .returning({
        id: sessions.id,
        userId: sessions.userId,
        expiresAt: sessions.expiresAt,
      });
    return session;
  }

  async findValidSession(
    tokenHash: string,
    now = new Date(),
  ): Promise<AuthenticatedSession | undefined> {
    const [row] = await this.db
      .select({
        id: sessions.id,
        userId: sessions.userId,
        expiresAt: sessions.expiresAt,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
        },
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)),
      )
      .limit(1);
    return row;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
}
