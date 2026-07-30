import type { PgliteAppDatabase } from "@/db/client";
import type { PublicUser } from "@/server/auth/user-repository";
import { AuthError } from "@/server/auth/service";
import { requireAdmin, requireUser } from "@/server/auth/current-user";

import {
  checkoutSettingKeys,
  defaultSettings,
  publicSettingKeys,
  settingsSchema,
  settingsUpdateSchema,
  type SiteSettings,
} from "./contract";
import { SettingsRepository } from "./repository";

function selectKeys<T extends object, K extends readonly (keyof T)[]>(
  value: T,
  keys: K,
): Pick<T, K[number]> {
  return Object.fromEntries(keys.map((key) => [key, value[key]])) as Pick<
    T,
    K[number]
  >;
}

export class SettingsService {
  private readonly repository: SettingsRepository;

  constructor(db: PgliteAppDatabase) {
    this.repository = new SettingsRepository(db);
  }

  async getAdminSettings(actor: PublicUser | undefined): Promise<SiteSettings> {
    requireAdmin(actor);
    return this.readCurrent();
  }

  async getPublicSettings() {
    return selectKeys(await this.readCurrent(), publicSettingKeys);
  }

  async getCheckoutSettings(actor: PublicUser | undefined) {
    requireUser(actor);
    return selectKeys(await this.readCurrent(), checkoutSettingKeys);
  }

  async getChatbotSettings() {
    const current = await this.readCurrent();
    return {
      fallbackResponse: current.chatbot_fallback_response,
      matchThreshold: current.chatbot_match_threshold,
      timeoutMs: current.chatbot_timeout_ms,
    };
  }

  async update(
    actor: PublicUser | undefined,
    input: unknown,
  ): Promise<SiteSettings> {
    const admin = requireAdmin(actor);
    const patch = settingsUpdateSchema.safeParse(input);
    if (!patch.success) {
      throw new AuthError(
        "VALIDATION_ERROR",
        "Cấu hình không hợp lệ.",
        400,
        patch.error.flatten().fieldErrors,
      );
    }

    const current = await this.readCurrent();
    const merged = settingsSchema.safeParse({ ...current, ...patch.data });
    if (!merged.success) {
      throw new AuthError(
        "VALIDATION_ERROR",
        "Cấu hình không hợp lệ.",
        400,
        merged.error.flatten().fieldErrors,
      );
    }

    await this.repository.writeAll(merged.data, admin.id);
    return merged.data;
  }

  private async readCurrent(): Promise<SiteSettings> {
    return settingsSchema.parse({
      ...defaultSettings,
      ...(await this.repository.readAll()),
    });
  }
}
