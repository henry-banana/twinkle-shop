import { PGlite } from "@electric-sql/pglite";
import { neon } from "@neondatabase/serverless";
import { drizzle as neonDrizzle } from "drizzle-orm/neon-http";
import { drizzle as pgliteDrizzle } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";

import { parseServerEnv } from "@/lib/env/schema";

import * as schema from "./schema";

const migrationsFolder = "drizzle";

export type PgliteAppDatabase = ReturnType<typeof createPgliteDatabase>;
export type NeonAppDatabase = ReturnType<typeof createNeonDatabase>;
export type AppDatabase = PgliteAppDatabase | NeonAppDatabase;

function createPgliteDatabase(client: PGlite) {
  return pgliteDrizzle({ client, schema });
}

function createNeonDatabase(databaseUrl: string) {
  return neonDrizzle(neon(databaseUrl), { schema });
}

let localDatabase:
  | { db: PgliteAppDatabase; client: PGlite }
  | { db: NeonAppDatabase }
  | undefined;

export async function getDatabase(): Promise<AppDatabase> {
  if (localDatabase) return localDatabase.db;

  const env = parseServerEnv(process.env);
  if (env.DATABASE_ADAPTER === "neon") {
    const db = createNeonDatabase(env.DATABASE_URL!);
    localDatabase = { db };
    return db;
  }

  const client = new PGlite(".pglite/twinkle-heart");
  const db = createPgliteDatabase(client);
  await migratePglite(db, { migrationsFolder });
  localDatabase = { db, client };
  return db;
}

export async function createTestDatabase() {
  const client = new PGlite();
  const db = createPgliteDatabase(client);
  await migratePglite(db, { migrationsFolder });

  return {
    db,
    close: () => client.close(),
  };
}
