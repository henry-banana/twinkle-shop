import { PGlite } from "@electric-sql/pglite";
import { neon } from "@neondatabase/serverless";
import { drizzle as neonDrizzle } from "drizzle-orm/neon-http";
import { migrate as migrateNeon } from "drizzle-orm/neon-http/migrator";
import { drizzle as pgliteDrizzle } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";

import { parseServerEnv } from "@/lib/env/schema";

import * as schema from "./schema";

async function run() {
  const env = parseServerEnv(process.env);

  if (env.DATABASE_ADAPTER === "neon") {
    const db = neonDrizzle(neon(env.DATABASE_URL!), { schema });
    await migrateNeon(db, { migrationsFolder: "drizzle" });
    return;
  }

  const client = new PGlite(".pglite/twinkle-heart");
  try {
    const db = pgliteDrizzle({ client, schema });
    await migratePglite(db, { migrationsFolder: "drizzle" });
  } finally {
    await client.close();
  }
}

run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown migration error";
  console.error(`Database migration failed: ${message}`);
  process.exitCode = 1;
});
