import type { PgliteAppDatabase } from "@/db/client";
import { siteSettings } from "@/db/schema";

import type { SiteSettings } from "./contract";

export class SettingsRepository {
  constructor(private readonly db: PgliteAppDatabase) {}

  async readAll(): Promise<Record<string, unknown>> {
    const rows = await this.db.select().from(siteSettings);
    return Object.fromEntries(rows.map((row) => [row.key, row.value]));
  }

  async writeAll(values: SiteSettings, updatedBy: string): Promise<void> {
    await this.db.transaction(async (transaction) => {
      for (const [key, value] of Object.entries(values)) {
        await transaction
          .insert(siteSettings)
          .values({ key, value, updatedBy, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: siteSettings.key,
            set: { value, updatedBy, updatedAt: new Date() },
          });
      }
    });
  }
}
