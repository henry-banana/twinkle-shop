import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle as neonDrizzle } from "drizzle-orm/neon-serverless";
import { drizzle as pgliteDrizzle } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import ws from "ws";

import { parseServerEnv } from "@/lib/env/schema";

import * as schema from "./schema";

const migrationsFolder = "drizzle";

export type PgliteAppDatabase = ReturnType<typeof createPgliteDatabase>;
export type NeonAppDatabase = ReturnType<typeof createNeonDatabase>["db"];
export type AppDatabase = PgliteAppDatabase;

function createPgliteDatabase(client: PGlite) {
  return pgliteDrizzle({ client, schema });
}

function createNeonDatabase(databaseUrl: string) {
  neonConfig.webSocketConstructor = ws;
  const client = new Pool({ connectionString: databaseUrl });
  return { db: neonDrizzle({ client, schema }), client };
}

type DatabaseState =
  | { adapter: "pglite"; db: PgliteAppDatabase; client: PGlite }
  | { adapter: "neon"; db: AppDatabase; client: Pool }
  | undefined;

const databaseGlobal = globalThis as typeof globalThis & {
  __twinkleDatabase?: DatabaseState;
};

export async function getDatabase(): Promise<AppDatabase> {
  if (databaseGlobal.__twinkleDatabase) {
    return databaseGlobal.__twinkleDatabase.db;
  }

  const env = parseServerEnv(process.env);
  if (env.DATABASE_ADAPTER === "neon") {
    const database = createNeonDatabase(env.DATABASE_URL!);
    // Both Drizzle PostgreSQL drivers expose the same relational query surface. Their
    // query-result HKTs are invariant, so normalize that driver-only type difference at
    // this boundary rather than leaking a union through every domain repository.
    const db = database.db as unknown as AppDatabase;
    databaseGlobal.__twinkleDatabase = {
      adapter: "neon",
      db,
      client: database.client,
    };
    return db;
  }

  const databasePath = ".pglite/twinkle-heart";
  mkdirSync(dirname(databasePath), { recursive: true });
  const client = new PGlite(databasePath, { extensions: { pg_trgm } });
  const db = createPgliteDatabase(client);
  await migratePglite(db, { migrationsFolder });
  databaseGlobal.__twinkleDatabase = { adapter: "pglite", db, client };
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
  if (current?.adapter === "pglite") {
    await current.client.close();
  } else if (current?.adapter === "neon") {
    await current.client.end();
  }
  databaseGlobal.__twinkleDatabase = undefined;
}
