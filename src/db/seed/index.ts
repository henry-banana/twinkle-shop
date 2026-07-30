import { getDatabase } from "@/db/client";

import { seedProducts } from "./products";

const db = await getDatabase();
await seedProducts(db);
console.log("Twinkle Heart catalog seeded.");
