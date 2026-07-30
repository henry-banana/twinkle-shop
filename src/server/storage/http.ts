import type { PgliteAppDatabase } from "@/db/client";
import { apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json } from "@/server/auth/http";
import { AuthError } from "@/server/auth/service";
import { productImages } from "@/db/schema";
import { eq } from "drizzle-orm";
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
    const asset = await new StorageService(db).upload(actor, file, kind);
    const productId = form.get("productId");
    if (kind === "PRODUCT_IMAGE" && typeof productId === "string") {
      await db.transaction(async (tx) => {
        await tx
          .update(productImages)
          .set({ isPrimary: false })
          .where(eq(productImages.productId, productId));
        await tx.insert(productImages).values({
          productId,
          imageAssetId: asset.id,
          isPrimary: true,
        });
      });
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
        "cache-control": "private, max-age=300",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
