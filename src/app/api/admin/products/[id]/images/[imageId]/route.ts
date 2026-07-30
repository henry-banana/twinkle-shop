import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";

import { getDatabase } from "@/db/client";
import { productImages, productVariants } from "@/db/schema";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser, requireAdmin } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { AuthError } from "@/server/auth/service";
import { StorageService } from "@/server/storage/service";

const updateSchema = z.object({
  altText: z.string().trim().min(1).max(255),
  sortOrder: z.number().int().min(0).max(1000),
  isPrimary: z.boolean(),
  variantId: z.string().uuid().nullable(),
});

async function context(request: Request, productId: string, imageId: string) {
  if (
    !z.string().uuid().safeParse(productId).success ||
    !z.string().uuid().safeParse(imageId).success
  )
    throw new AuthError(
      "VALIDATION_ERROR",
      "Mã sản phẩm hoặc ảnh không hợp lệ.",
      400,
    );
  const db = await getDatabase();
  const actor = await getCurrentUser(request, db);
  requireAdmin(actor);
  const [image] = await db
    .select()
    .from(productImages)
    .where(
      and(
        eq(productImages.id, imageId),
        eq(productImages.productId, productId),
      ),
    )
    .limit(1);
  if (!image)
    throw new AuthError("PRODUCT_IMAGE_NOT_FOUND", "Không tìm thấy ảnh.", 404);
  return { db, actor, image };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> },
) {
  try {
    const { id, imageId } = await params;
    const { db, image } = await context(request, id, imageId);
    const parsed = updateSchema.safeParse(await readJson(request));
    if (!parsed.success)
      throw new AuthError(
        "VALIDATION_ERROR",
        "Thông tin ảnh không hợp lệ.",
        400,
      );
    if (image.isPrimary && !parsed.data.isPrimary)
      throw new AuthError(
        "PRIMARY_IMAGE_REQUIRED",
        "Hãy chọn một ảnh khác làm ảnh chính trước.",
        409,
      );
    if (parsed.data.variantId) {
      const [variant] = await db
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(
          and(
            eq(productVariants.id, parsed.data.variantId),
            eq(productVariants.productId, image.productId),
          ),
        )
        .limit(1);
      if (!variant)
        throw new AuthError(
          "VARIANT_NOT_FOUND",
          "Phiên bản ảnh không thuộc sản phẩm này.",
          400,
        );
    }
    const updated = await db.transaction(async (tx) => {
      if (parsed.data.isPrimary)
        await tx
          .update(productImages)
          .set({ isPrimary: false })
          .where(eq(productImages.productId, image.productId));
      const [row] = await tx
        .update(productImages)
        .set(parsed.data)
        .where(eq(productImages.id, image.id))
        .returning();
      return row;
    });
    return json(apiSuccess({ image: updated }));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> },
) {
  try {
    const { id, imageId } = await params;
    const { db, actor, image } = await context(request, id, imageId);
    await db.transaction(async (tx) => {
      await tx.delete(productImages).where(eq(productImages.id, image.id));
      if (image.isPrimary) {
        const [next] = await tx
          .select({ id: productImages.id })
          .from(productImages)
          .where(eq(productImages.productId, image.productId))
          .orderBy(asc(productImages.sortOrder))
          .limit(1);
        if (next)
          await tx
            .update(productImages)
            .set({ isPrimary: true })
            .where(eq(productImages.id, next.id));
      }
    });
    await new StorageService(db)
      .removeOrphan(actor, image.imageAssetId)
      .catch((cleanupError: unknown) => {
        console.warn(
          "Product image deletion cleanup failed",
          cleanupError instanceof Error ? cleanupError.message : "unknown",
        );
      });
    return json(apiSuccess({ deleted: true }));
  } catch (error) {
    return errorResponse(error);
  }
}
