import type { PgliteAppDatabase } from "@/db/client";
import { users } from "@/db/schema";
import { hashPassword } from "@/server/auth/password";
export async function seedAdmin(
  db: PgliteAppDatabase,
  email?: string,
  password?: string,
) {
  if (!email || !password) return;
  await db
    .insert(users)
    .values({
      name: "Twinkle Heart Admin",
      email: email.trim().toLowerCase(),
      passwordHash: await hashPassword(password),
      role: "ADMIN",
    })
    .onConflictDoUpdate({
      target: users.email,
      set: {
        role: "ADMIN",
        passwordHash: await hashPassword(password),
        updatedAt: new Date(),
      },
    });
}
