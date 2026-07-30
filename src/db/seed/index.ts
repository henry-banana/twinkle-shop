import { loadEnvConfig } from "@next/env";

import { closeDatabase, getDatabase } from "@/db/client";

import { seedProducts } from "./products";
import { seedChatbot } from "./chatbot";
import { seedAdmin } from "./admin";
import { parseServerEnv } from "@/lib/env/schema";

async function main() {
  loadEnvConfig(process.cwd());
  const db = await getDatabase();
  await seedProducts(db);
  await seedChatbot(db);
  const env = parseServerEnv(process.env);
  await seedAdmin(db, env.ADMIN_SEED_EMAIL, env.ADMIN_SEED_PASSWORD);
  console.log("Twinkle Heart catalog seeded.");
  await closeDatabase();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
