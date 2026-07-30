import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { eq } from "drizzle-orm";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import {
  imageAssets,
  orderPaymentProofRevisions,
  orders,
  users,
} from "@/db/schema";
import { StorageService } from "@/server/storage/service";
import type { PublicUser } from "@/server/auth/user-repository";

describe("StorageService private proof access", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;
  let customer: PublicUser;
  let storageRoot: string;

  beforeEach(async () => {
    const testDatabase = await createTestDatabase();
    db = testDatabase.db;
    close = testDatabase.close;
    [customer] = await db
      .insert(users)
      .values({
        name: "Lan",
        email: "storage-owner@example.com",
        passwordHash: "x",
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });
    storageRoot = await mkdtemp(join(tmpdir(), "twinkle-storage-"));
    process.env.AUTH_SECRET = "test-secret-that-is-at-least-32-characters";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.STORAGE_ADAPTER = "local";
    process.env.LOCAL_STORAGE_PATH = storageRoot;
  });

  afterEach(async () => {
    await close();
    await rm(storageRoot, { recursive: true, force: true });
  });

  it("returns no private proof bytes to the customer who uploaded it", async () => {
    const [asset] = await db
      .insert(imageAssets)
      .values({
        kind: "PAYMENT_PROOF",
        provider: "local",
        storageKey: "payment-proofs/private-owner.png",
        storedName: "private-owner.png",
        originalName: "proof.png",
        mimeType: "image/png",
        sizeBytes: 12,
        createdBy: customer.id,
      })
      .returning();

    await expect(
      new StorageService(db).read(customer, asset.id),
    ).rejects.toMatchObject({
      code: "ASSET_NOT_FOUND",
      status: 404,
    });
  });

  it("lets a customer remove only their own unlinked temporary proof", async () => {
    const storageKey = "payment-proofs/unlinked.png";
    await mkdir(join(storageRoot, "payment-proofs"), { recursive: true });
    await writeFile(join(storageRoot, storageKey), "proof-bytes");
    const [asset] = await db
      .insert(imageAssets)
      .values({
        kind: "PAYMENT_PROOF",
        provider: "local",
        storageKey,
        storedName: "unlinked.png",
        originalName: "proof.png",
        mimeType: "image/png",
        sizeBytes: 11,
        createdBy: customer.id,
      })
      .returning();

    await new StorageService(db).removeOrphan(customer, asset.id);

    expect(
      await db.select().from(imageAssets).where(eq(imageAssets.id, asset.id)),
    ).toHaveLength(0);
    await expect(readFile(join(storageRoot, storageKey))).rejects.toMatchObject(
      {
        code: "ENOENT",
      },
    );
  });

  it("keeps every proof that has been linked to an order", async () => {
    const storageKey = "payment-proofs/linked.png";
    await mkdir(join(storageRoot, "payment-proofs"), { recursive: true });
    await writeFile(join(storageRoot, storageKey), "proof-bytes");
    const [asset] = await db
      .insert(imageAssets)
      .values({
        kind: "PAYMENT_PROOF",
        provider: "local",
        storageKey,
        storedName: "linked.png",
        originalName: "proof.png",
        mimeType: "image/png",
        sizeBytes: 11,
        createdBy: customer.id,
      })
      .returning();
    const [order] = await db
      .insert(orders)
      .values({
        code: `TH${crypto.randomUUID().slice(0, 8)}`,
        userId: customer.id,
        idempotencyKey: crypto.randomUUID(),
        recipientName: customer.name,
        phone: "0901234567",
        address: null,
        deliveryMethod: "PICKUP",
        paymentMethod: "BANK_TRANSFER",
        paymentProofAssetId: asset.id,
        paymentProofStatus: "UPLOADED",
        subtotal: 10_000,
        deliveryFee: 0,
        total: 10_000,
      })
      .returning();
    await db.insert(orderPaymentProofRevisions).values({
      orderId: order.id,
      assetId: asset.id,
      uploadedByUserId: customer.id,
    });

    await expect(
      new StorageService(db).removeOrphan(customer, asset.id),
    ).rejects.toMatchObject({ code: "ASSET_LINKED", status: 409 });
    await expect(readFile(join(storageRoot, storageKey))).resolves.toBeTruthy();
  });
});
