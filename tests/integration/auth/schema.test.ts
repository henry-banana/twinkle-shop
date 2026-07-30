import { describe, expect, it } from "vitest";

import { createTestDatabase } from "@/db/client";
import { users } from "@/db/schema";

describe("identity schema", () => {
  it("defaults new users to CUSTOMER and enforces unique normalized email", async () => {
    const { db, close } = await createTestDatabase();

    try {
      const [user] = await db
        .insert(users)
        .values({
          name: "Lan",
          email: "lan@example.com",
          passwordHash: "hash",
        })
        .returning();

      expect(user.role).toBe("CUSTOMER");
      await expect(
        db.insert(users).values({
          name: "Other",
          email: "lan@example.com",
          passwordHash: "hash",
        }),
      ).rejects.toThrow();
    } finally {
      await close();
    }
  });
});
