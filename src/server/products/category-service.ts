import { asc, eq } from "drizzle-orm";
import { z } from "zod";

import type { PgliteAppDatabase } from "@/db/client";
import { productCategories } from "@/db/schema";
import { requireAdmin } from "@/server/auth/current-user";
import { AuthError } from "@/server/auth/service";
import type { PublicUser } from "@/server/auth/user-repository";

const categorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(140),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(1000),
});

export class ProductCategoryService {
  constructor(private readonly db: PgliteAppDatabase) {}

  async list(actor: PublicUser | undefined) {
    requireAdmin(actor);
    return this.db
      .select()
      .from(productCategories)
      .orderBy(asc(productCategories.sortOrder), asc(productCategories.name));
  }

  async create(actor: PublicUser | undefined, input: unknown) {
    requireAdmin(actor);
    const data = this.parse(input);
    try {
      const [category] = await this.db
        .insert(productCategories)
        .values(data)
        .returning();
      return category;
    } catch (error) {
      if (String(error).toLowerCase().includes("unique"))
        throw new AuthError(
          "CATEGORY_EXISTS",
          "Tên hoặc slug danh mục đã tồn tại.",
          409,
        );
      throw error;
    }
  }

  async update(actor: PublicUser | undefined, id: string, input: unknown) {
    requireAdmin(actor);
    const data = this.parse(input);
    try {
      const [category] = await this.db
        .update(productCategories)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(productCategories.id, id))
        .returning();
      if (!category)
        throw new AuthError(
          "CATEGORY_NOT_FOUND",
          "Không tìm thấy danh mục.",
          404,
        );
      return category;
    } catch (error) {
      if (error instanceof AuthError) throw error;
      if (String(error).toLowerCase().includes("unique"))
        throw new AuthError(
          "CATEGORY_EXISTS",
          "Tên hoặc slug danh mục đã tồn tại.",
          409,
        );
      throw error;
    }
  }

  private parse(input: unknown) {
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success)
      throw new AuthError(
        "VALIDATION_ERROR",
        "Thông tin danh mục không hợp lệ.",
        400,
        parsed.error.flatten().fieldErrors,
      );
    return parsed.data;
  }
}
