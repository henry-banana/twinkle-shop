import { Readable } from "node:stream";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import {
  dirname,
  extname,
  isAbsolute,
  join,
  normalize,
  relative,
} from "node:path";
import { google } from "googleapis";
import { eq } from "drizzle-orm";

import type { PgliteAppDatabase } from "@/db/client";
import { imageAssets, orderPaymentProofRevisions } from "@/db/schema";
import { parseServerEnv } from "@/lib/env/schema";
import { requireAdmin, requireUser } from "@/server/auth/current-user";
import { AuthError } from "@/server/auth/service";
import type { PublicUser } from "@/server/auth/user-repository";
import { SettingsService } from "@/server/settings/service";

type StoredFile = { key: string; provider: "local" | "google-drive" };
interface StorageAdapter {
  save(
    key: string,
    bytes: Uint8Array,
    mimeType: string,
    isPublic: boolean,
  ): Promise<StoredFile>;
  read(key: string): Promise<Uint8Array>;
  remove(key: string): Promise<void>;
}

class LocalStorageAdapter implements StorageAdapter {
  constructor(private readonly root: string) {}
  private path(key: string) {
    const path = normalize(join(this.root, key));
    const safeRoot = normalize(this.root);
    const pathFromRoot = relative(safeRoot, path);
    if (pathFromRoot.startsWith("..") || isAbsolute(pathFromRoot))
      throw new Error("Unsafe storage path");
    return path;
  }
  async save(key: string, bytes: Uint8Array) {
    const path = this.path(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
    return { key, provider: "local" as const };
  }
  async read(key: string) {
    return new Uint8Array(await readFile(this.path(key)));
  }
  async remove(key: string) {
    try {
      await unlink(this.path(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
}

class GoogleDriveStorageAdapter implements StorageAdapter {
  private readonly drive;
  constructor(
    private readonly folderId: string,
    env: ReturnType<typeof parseServerEnv>,
  ) {
    const auth = new google.auth.OAuth2(
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
    );
    auth.setCredentials({ refresh_token: env.GOOGLE_REFRESH_TOKEN });
    this.drive = google.drive({ version: "v3", auth });
  }
  async save(
    key: string,
    bytes: Uint8Array,
    mimeType: string,
    isPublic: boolean,
  ) {
    const response = await this.drive.files.create({
      requestBody: { name: key.split("/").at(-1), parents: [this.folderId] },
      media: { mimeType, body: Readable.from(Buffer.from(bytes)) },
      fields: "id",
    });
    if (!response.data.id)
      throw new Error("Google Drive did not return a file id");
    if (isPublic) {
      try {
        await this.drive.permissions.create({
          fileId: response.data.id,
          requestBody: { type: "anyone", role: "reader" },
        });
      } catch (error) {
        await this.drive.files
          .delete({ fileId: response.data.id })
          .catch(() => undefined);
        throw error;
      }
    }
    return { key: response.data.id, provider: "google-drive" as const };
  }
  async read(key: string) {
    const response = await this.drive.files.get(
      { fileId: key, alt: "media" },
      { responseType: "arraybuffer" },
    );
    return new Uint8Array(response.data as ArrayBuffer);
  }
  async remove(key: string) {
    await this.drive.files.delete({ fileId: key });
  }
}

const allowedMimes = new Set(["image/jpeg", "image/png", "image/webp"]);
export class StorageService {
  constructor(private readonly db: PgliteAppDatabase) {}
  async upload(
    actor: PublicUser | undefined,
    file: File,
    kind: "PRODUCT_IMAGE" | "PAYMENT_PROOF",
  ) {
    const user =
      kind === "PRODUCT_IMAGE" ? requireAdmin(actor) : requireUser(actor);
    const settings = await new SettingsService(this.db).getCheckoutSettings(
      user,
    );
    if (!allowedMimes.has(file.type))
      throw new AuthError(
        "UNSUPPORTED_IMAGE_TYPE",
        "Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.",
        400,
      );
    if (file.size <= 0 || file.size > settings.maximum_image_upload_bytes)
      throw new AuthError(
        "IMAGE_TOO_LARGE",
        "Ảnh vượt quá dung lượng cho phép.",
        413,
      );
    const env = parseServerEnv(process.env);
    const extension =
      extname(file.name).toLowerCase() || `.${file.type.split("/")[1]}`;
    const logicalKey = `${kind === "PAYMENT_PROOF" ? "payment-proofs" : "product-images"}/${crypto.randomUUID()}${extension}`;
    const adapter: StorageAdapter =
      env.STORAGE_ADAPTER === "google-drive"
        ? new GoogleDriveStorageAdapter(
            kind === "PAYMENT_PROOF"
              ? env.GOOGLE_PAYMENT_PROOF_FOLDER_ID!
              : env.GOOGLE_PRODUCT_IMAGE_FOLDER_ID!,
            env,
          )
        : new LocalStorageAdapter(env.LOCAL_STORAGE_PATH);
    const stored = await adapter.save(
      logicalKey,
      new Uint8Array(await file.arrayBuffer()),
      file.type,
      kind === "PRODUCT_IMAGE",
    );
    try {
      const [asset] = await this.db
        .insert(imageAssets)
        .values({
          kind,
          provider: stored.provider,
          storageKey: stored.key,
          storedName: logicalKey.split("/").at(-1)!,
          originalName: file.name.slice(0, 255),
          mimeType: file.type,
          sizeBytes: file.size,
          isPublic: kind === "PRODUCT_IMAGE",
          createdBy: user.id,
        })
        .returning();
      return asset;
    } catch (error) {
      await adapter.remove(stored.key).catch((cleanupError: unknown) => {
        console.warn(
          "Storage cleanup failed",
          cleanupError instanceof Error ? cleanupError.message : "unknown",
        );
      });
      throw error;
    }
  }

  async removeOrphan(actor: PublicUser | undefined, id: string) {
    const user = requireUser(actor);
    const [asset] = await this.db
      .select()
      .from(imageAssets)
      .where(eq(imageAssets.id, id))
      .limit(1);
    if (!asset) return;
    if (asset.kind === "PRODUCT_IMAGE") {
      requireAdmin(user);
    } else {
      if (user.role !== "ADMIN" && asset.createdBy !== user.id)
        throw new AuthError("ASSET_NOT_FOUND", "Không tìm thấy ảnh.", 404);
      const [linked] = await this.db
        .select({ id: orderPaymentProofRevisions.id })
        .from(orderPaymentProofRevisions)
        .where(eq(orderPaymentProofRevisions.assetId, asset.id))
        .limit(1);
      if (linked)
        throw new AuthError(
          "ASSET_LINKED",
          "Ảnh thanh toán đã thuộc một đơn hàng và không thể xóa.",
          409,
        );
    }
    const env = parseServerEnv(process.env);
    const adapter: StorageAdapter =
      asset.provider === "google-drive"
        ? new GoogleDriveStorageAdapter(
            asset.kind === "PAYMENT_PROOF"
              ? env.GOOGLE_PAYMENT_PROOF_FOLDER_ID!
              : env.GOOGLE_PRODUCT_IMAGE_FOLDER_ID!,
            env,
          )
        : new LocalStorageAdapter(env.LOCAL_STORAGE_PATH);
    await adapter.remove(asset.storageKey);
    await this.db.delete(imageAssets).where(eq(imageAssets.id, id));
  }
  async read(actor: PublicUser | undefined, id: string) {
    const [asset] = await this.db
      .select()
      .from(imageAssets)
      .where(eq(imageAssets.id, id))
      .limit(1);
    if (!asset)
      throw new AuthError("ASSET_NOT_FOUND", "Không tìm thấy ảnh.", 404);
    if (!asset.isPublic) {
      try {
        requireAdmin(actor);
      } catch {
        throw new AuthError("ASSET_NOT_FOUND", "Không tìm thấy ảnh.", 404);
      }
    }
    const env = parseServerEnv(process.env);
    const adapter: StorageAdapter =
      asset.provider === "google-drive"
        ? new GoogleDriveStorageAdapter(
            asset.kind === "PAYMENT_PROOF"
              ? env.GOOGLE_PAYMENT_PROOF_FOLDER_ID!
              : env.GOOGLE_PRODUCT_IMAGE_FOLDER_ID!,
            env,
          )
        : new LocalStorageAdapter(env.LOCAL_STORAGE_PATH);
    return { asset, bytes: await adapter.read(asset.storageKey) };
  }
}
