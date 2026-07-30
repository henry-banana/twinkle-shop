import { and, eq, notInArray } from "drizzle-orm";
import type { ZodError } from "zod";

import type { PgliteAppDatabase } from "@/db/client";
import { products, productVariants } from "@/db/schema";
import {
  productInputSchema,
  type ProductInput,
} from "@/lib/validation/product";
import { requireAdmin } from "@/server/auth/current-user";
import { AuthError } from "@/server/auth/service";
import type { PublicUser } from "@/server/auth/user-repository";

export type ProductReferenceChecker = {
  hasOrderItems(productId: string): Promise<boolean>;
};

const noReferences: ProductReferenceChecker = {
  async hasOrderItems() {
    return false;
  },
};

function validationError(error: ZodError): AuthError {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return new AuthError(
    "VALIDATION_ERROR",
    "Vui lòng kiểm tra lại sản phẩm.",
    400,
    fieldErrors,
  );
}

function translateWriteError(error: unknown): never {
  const nestedCause =
    typeof error === "object" && error !== null && "cause" in error
      ? String(error.cause)
      : "";
  const message = `${String(error)} ${nestedCause}`.toLowerCase();
  if (
    message.includes("products_slug_unique") ||
    (message.includes("unique") && message.includes("slug"))
  ) {
    throw new AuthError(
      "PRODUCT_SLUG_EXISTS",
      "Slug này đã được sử dụng.",
      409,
      {
        slug: ["Slug này đã được sử dụng."],
      },
    );
  }
  if (message.includes("foreign key")) {
    throw new AuthError("CATEGORY_NOT_FOUND", "Danh mục không tồn tại.", 400, {
      categoryId: ["Danh mục không tồn tại."],
    });
  }
  throw error;
}

export class ProductService {
  constructor(
    private readonly db: PgliteAppDatabase,
    private readonly references: ProductReferenceChecker = noReferences,
  ) {}

  async create(actor: PublicUser | undefined, input: unknown) {
    requireAdmin(actor);
    const data = this.parse(input);
    try {
      return await this.db.transaction(async (tx) => {
        const [product] = await tx
          .insert(products)
          .values(this.productValues(data))
          .returning();
        if (data.variants.length) {
          await tx.insert(productVariants).values(
            data.variants.map((variant, index) => ({
              productId: product.id,
              name: variant.name,
              priceOverride: variant.priceOverride,
              isActive: variant.isActive,
              sortOrder: index,
            })),
          );
        }
        return product;
      });
    } catch (error) {
      translateWriteError(error);
    }
  }

  async update(actor: PublicUser | undefined, id: string, input: unknown) {
    requireAdmin(actor);
    const data = this.parse(input);
    await this.ensureProduct(id);
    try {
      return await this.db.transaction(async (tx) => {
        const [product] = await tx
          .update(products)
          .set({ ...this.productValues(data), updatedAt: new Date() })
          .where(eq(products.id, id))
          .returning();
        const retainedIds = data.variants.flatMap((variant) =>
          variant.id ? [variant.id] : [],
        );
        if (retainedIds.length) {
          await tx
            .update(productVariants)
            .set({ isActive: false, updatedAt: new Date() })
            .where(
              and(
                eq(productVariants.productId, id),
                notInArray(productVariants.id, retainedIds),
              ),
            );
        } else {
          await tx
            .update(productVariants)
            .set({ isActive: false, updatedAt: new Date() })
            .where(eq(productVariants.productId, id));
        }
        for (const [index, variant] of data.variants.entries()) {
          if (variant.id) {
            const updated = await tx
              .update(productVariants)
              .set({
                name: variant.name,
                priceOverride: variant.priceOverride,
                isActive: variant.isActive,
                sortOrder: index,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(productVariants.id, variant.id),
                  eq(productVariants.productId, id),
                ),
              )
              .returning({ id: productVariants.id });
            if (!updated.length)
              throw new AuthError(
                "VARIANT_NOT_FOUND",
                "Phiên bản sản phẩm không hợp lệ.",
                400,
              );
          } else {
            await tx.insert(productVariants).values({
              productId: id,
              name: variant.name,
              priceOverride: variant.priceOverride,
              isActive: variant.isActive,
              sortOrder: index,
            });
          }
        }
        return product;
      });
    } catch (error) {
      translateWriteError(error);
    }
  }

  async remove(actor: PublicUser | undefined, id: string) {
    requireAdmin(actor);
    await this.ensureProduct(id);
    if (await this.references.hasOrderItems(id)) {
      throw new AuthError(
        "PRODUCT_REFERENCED",
        "Sản phẩm đã có trong đơn hàng. Hãy ngừng hiển thị thay vì xóa.",
        409,
      );
    }
    await this.db.delete(products).where(eq(products.id, id));
    return { deleted: true };
  }

  async deactivate(actor: PublicUser | undefined, id: string) {
    requireAdmin(actor);
    await this.ensureProduct(id);
    const [product] = await this.db
      .update(products)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return product;
  }

  private parse(input: unknown): ProductInput {
    const parsed = productInputSchema.safeParse(input);
    if (!parsed.success) throw validationError(parsed.error);
    return parsed.data;
  }

  private productValues(data: ProductInput) {
    return {
      name: data.name,
      slug: data.slug,
      description: data.description,
      categoryId: data.categoryId,
      basePrice: data.basePrice,
      isActive: data.isActive,
      isBestSeller: data.isBestSeller,
      availabilityStatus: data.availabilityStatus,
      maxQuantityPerOrder: data.maxQuantityPerOrder,
    };
  }

  private async ensureProduct(id: string) {
    const [product] = await this.db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1);
    if (!product)
      throw new AuthError("PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm.", 404);
    return product;
  }
}
