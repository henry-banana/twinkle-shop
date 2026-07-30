import type { PgliteAppDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json } from "@/server/auth/http";
import { AuthError } from "@/server/auth/service";
import { productImages, products } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { StorageService } from "./service";

export async function handleUpload(
  request: Request,
  db: PgliteAppDatabase,
  kind: "PRODUCT_IMAGE" | "PAYMENT_PROOF",
) {
  try {
    const actor = await getCurrentUser(request, db);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File))
      throw new AuthError("VALIDATION_ERROR", "Vui lòng chọn một ảnh.", 400);
    const productId = form.get("productId");
    let validatedProductId: string | undefined;
    let productImageInput:
      { isPrimary: boolean; sortOrder: number; altText: string } | undefined;
    if (kind === "PRODUCT_IMAGE") {
      const parsedProductId = z.string().uuid().safeParse(productId);
      if (!parsedProductId.success)
        throw new AuthError("VALIDATION_ERROR", "Sản phẩm không hợp lệ.", 400);
      const [product] = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.id, parsedProductId.data))
        .limit(1);
      if (!product)
        throw new AuthError(
          "PRODUCT_NOT_FOUND",
          "Không tìm thấy sản phẩm.",
          404,
        );
      validatedProductId = product.id;
      const parsedImageInput = z
        .object({
          isPrimary: z.enum(["true", "false"]).default("false"),
          sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
          altText: z.string().trim().min(1).max(255),
        })
        .safeParse({
          isPrimary: form.get("isPrimary") ?? "false",
          sortOrder: form.get("sortOrder") ?? 0,
          altText: form.get("altText"),
        });
      if (!parsedImageInput.success)
        throw new AuthError(
          "VALIDATION_ERROR",
          "Thông tin ảnh sản phẩm không hợp lệ.",
          400,
        );
      productImageInput = {
        ...parsedImageInput.data,
        isPrimary: parsedImageInput.data.isPrimary === "true",
      };
    }
    const storage = new StorageService(db);
    const asset = await storage.upload(actor, file, kind);
    if (validatedProductId) {
      try {
        await db.transaction(async (tx) => {
          const [currentPrimary] = await tx
            .select({ id: productImages.id })
            .from(productImages)
            .where(
              and(
                eq(productImages.productId, validatedProductId),
                eq(productImages.isPrimary, true),
              ),
            )
            .limit(1);
          const isPrimary =
            productImageInput!.isPrimary || currentPrimary === undefined;
          if (isPrimary)
            await tx
              .update(productImages)
              .set({ isPrimary: false })
              .where(eq(productImages.productId, validatedProductId));
          await tx.insert(productImages).values({
            productId: validatedProductId,
            imageAssetId: asset.id,
            isPrimary,
            sortOrder: productImageInput!.sortOrder,
            altText: productImageInput!.altText,
          });
        });
      } catch (error) {
        await storage.removeOrphan(actor, asset.id).catch((cleanupError) => {
          console.warn(
            "Product image cleanup failed",
            cleanupError instanceof Error ? cleanupError.message : "unknown",
          );
        });
        throw error;
      }
    }
    return json(
      apiSuccess({
        asset: {
          id: asset.id,
          originalName: asset.originalName,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
        },
      }),
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function handleAssetRead(
  request: Request,
  db: PgliteAppDatabase,
  id: string,
) {
  try {
    const actor = await getCurrentUser(request, db);
    const { asset, bytes } = await new StorageService(db).read(actor, id);
    return new Response(bytes as BodyInit, {
      headers: {
        "content-type": asset.mimeType,
        "content-length": String(asset.sizeBytes),
        "cache-control": asset.isPublic
          ? "public, max-age=3600"
          : "private, max-age=300",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleAssetRemove(
  request: Request,
  db: PgliteAppDatabase,
  id: string,
) {
  try {
    const actor = await getCurrentUser(request, db);
    await new StorageService(db).removeOrphan(actor, id);
    return json(apiSuccess({ deleted: true }));
  } catch (error) {
    return errorResponse(error);
  }
}
