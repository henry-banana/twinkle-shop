import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { neon } from "@neondatabase/serverless";
import { drizzle as neonDrizzle } from "drizzle-orm/neon-http";
import { drizzle as pgliteDrizzle } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

import { parseServerEnv } from "@/lib/env/schema";

import * as schema from "./schema";

const migrationsFolder = "drizzle";

export type PgliteAppDatabase = ReturnType<typeof createPgliteDatabase>;
export type NeonAppDatabase = ReturnType<typeof createNeonDatabase>;
export type AppDatabase = PgliteAppDatabase;

function createPgliteDatabase(client: PGlite) {
  return pgliteDrizzle({ client, schema });
}

function createNeonDatabase(databaseUrl: string) {
  return neonDrizzle(neon(databaseUrl), { schema });
}

type DatabaseState =
  { db: PgliteAppDatabase; client: PGlite } | { db: AppDatabase } | undefined;

const databaseGlobal = globalThis as typeof globalThis & {
  __twinkleDatabase?: DatabaseState;
};

export async function getDatabase(): Promise<AppDatabase> {
  if (databaseGlobal.__twinkleDatabase) {
    return databaseGlobal.__twinkleDatabase.db;
  }

  const env = parseServerEnv(process.env);
  if (env.DATABASE_ADAPTER === "neon") {
    // Both Drizzle PostgreSQL drivers expose the same relational query surface. Their
    // query-result HKTs are invariant, so normalize that driver-only type difference at
    // this boundary rather than leaking a union through every domain repository.
    const db = createNeonDatabase(env.DATABASE_URL!) as unknown as AppDatabase;
    databaseGlobal.__twinkleDatabase = { db };
    return db;
  }

  const databasePath = ".pglite/twinkle-heart";
  mkdirSync(dirname(databasePath), { recursive: true });
  const client = new PGlite(databasePath, { extensions: { pg_trgm } });
  const db = createPgliteDatabase(client);
  await migratePglite(db, { migrationsFolder });
  databaseGlobal.__twinkleDatabase = { db, client };
  return db;
}

export async function createTestDatabase() {
  const client = new PGlite({ extensions: { pg_trgm } });
  const db = createPgliteDatabase(client);
  await migratePglite(db, { migrationsFolder });

  return {
    db,
    close: () => client.close(),
  };
}

export async function closeDatabase(): Promise<void> {
  const current = databaseGlobal.__twinkleDatabase;
  if (current && "client" in current) {
    await current.client.close();
  }
  databaseGlobal.__twinkleDatabase = undefined;
}
