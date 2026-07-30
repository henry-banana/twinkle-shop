import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { neon } from "@neondatabase/serverless";
import { drizzle as neonDrizzle } from "drizzle-orm/neon-http";
import { migrate as migrateNeon } from "drizzle-orm/neon-http/migrator";
import { drizzle as pgliteDrizzle } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { loadEnvConfig } from "@next/env";
import { mkdirSync } from "node:fs";

import { parseServerEnv } from "@/lib/env/schema";

import * as schema from "./schema";

async function run() {
  loadEnvConfig(process.cwd());
  const env = parseServerEnv(process.env);

  if (env.DATABASE_ADAPTER === "neon") {
    const db = neonDrizzle(neon(env.DATABASE_URL!), { schema });
    await migrateNeon(db, { migrationsFolder: "drizzle" });
    return;
  }

  mkdirSync(".pglite", { recursive: true });
  const client = new PGlite(".pglite/twinkle-heart", {
    extensions: { pg_trgm },
  });
  try {
    const db = pgliteDrizzle({ client, schema });
    await migratePglite(db, { migrationsFolder: "drizzle" });
  } finally {
    await client.close();
  }
}

run().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown migration error";
  console.error(`Database migration failed: ${message}`);
  process.exitCode = 1;
});
