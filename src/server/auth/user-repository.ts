import { eq } from "drizzle-orm";

import type { PgliteAppDatabase } from "@/db/client";
import { users, type NewUser } from "@/db/schema";

export type AuthDatabase = Pick<
  PgliteAppDatabase,
  "select" | "insert" | "delete"
>;

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
  createdAt: Date;
};

export class UserRepository {
  constructor(private readonly db: AuthDatabase) {}

  async findByEmail(email: string) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return user;
  }

  async findPublicById(id: string): Promise<PublicUser | undefined> {
    const [user] = await this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return user;
  }

  async insertCustomer(input: Omit<NewUser, "role">): Promise<PublicUser> {
    const [user] = await this.db
      .insert(users)
      .values({ ...input, role: "CUSTOMER" })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });
    return user;
  }
}
