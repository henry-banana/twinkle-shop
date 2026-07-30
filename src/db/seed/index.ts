import { loadEnvConfig } from "@next/env";

import { getDatabase } from "@/db/client";

import { seedProducts } from "./products";

async function main() {
  loadEnvConfig(process.cwd());
  const db = await getDatabase();
  await seedProducts(db);
  console.log("Twinkle Heart catalog seeded.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
