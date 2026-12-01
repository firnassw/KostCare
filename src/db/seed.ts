try {
  process.loadEnvFile?.();
} catch {
  // ignore when .env is absent
}

import { db } from "./index";
import { foodMaster } from "./schema";
import { FOOD_MASTER_SEED } from "./seed-data";

async function main() {
  console.log("Seeding food_master...");
  await db
    .insert(foodMaster)
    .values(FOOD_MASTER_SEED)
    .onConflictDoNothing({ target: foodMaster.id });
  console.log(`Seeded ${FOOD_MASTER_SEED.length} food items.`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
