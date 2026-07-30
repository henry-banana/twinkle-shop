# Google Drive Storage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Store public product images and private customer payment proofs through a provider-neutral service with safe local/test adapters.

**Architecture:** Domain services depend on `StorageService`. The Google adapter uses OAuth refresh credentials and separate Drive folders; metadata and ownership live in PostgreSQL. Private proof bytes are served only after server authorization.

**Tech Stack:** TypeScript, Google Drive API (`googleapis`), Drizzle ORM, Zod, local filesystem, Vitest, PGlite integration tests.

---

## Owned files

```text
src/db/schema/assets.ts
src/db/schema/product-images.ts
src/server/storage/*
src/lib/validation/image.ts
src/app/api/uploads/payment-proof/*
src/app/api/admin/images/*
src/app/api/admin/payment-proofs/*
docs/setup/google-drive.md
tests/unit/storage/*
tests/integration/storage/*
```

Catalog/order services link internal asset IDs; they never import Google APIs.

### Task 1: Create Spec Kit plan/tasks

- [ ] Run `/speckit.plan` for Feature 005 with `StorageService`, public/private folder policy, metadata model, ownership/link state, compensating cleanup, provider errors, local adapter, and production credential validation.
- [ ] Run `/speckit.tasks`; retain FR-IMG-001..006 traceability.
- [ ] Verify/commit:

```bash
if rg -n "TBD|TODO|NEEDS CLARIFICATION" specs/005-drive-storage; then exit 1; fi
git add specs/005-drive-storage
git commit -m "docs: plan Google Drive storage

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 2: Define file validation and storage contract

**Files:**
- Create: `src/lib/validation/image.ts`
- Create: `src/server/storage/types.ts`
- Create: `src/server/storage/service.ts`
- Test: `tests/unit/storage/validation.test.ts`

- [ ] **Write failing validation tests**

Test empty, > configured max, SVG/PDF rejection, JPG/JPEG/PNG/WebP acceptance, and filename sanitization/random key independence.

```ts
expect(validateImage({ size: 0, type: "image/png", name: "x.png" }, 4_000_000)).toMatchObject({ success: false, code: "UPLOAD_EMPTY" });
```

- [ ] **Verify failure**

```bash
npm test -- tests/unit/storage/validation.test.ts
```

- [ ] **Implement validation and interface**

```ts
export type FileInput = { bytes: Uint8Array; originalFilename: string; mimeType: "image/jpeg" | "image/png" | "image/webp" };
export type StoredFile = { providerFileId: string; storedFilename: string; mimeType: string; fileSize: number; isPublic: boolean };
export interface StorageService {
  uploadPublicImage(input: FileInput): Promise<StoredFile>;
  uploadPrivateImage(input: FileInput): Promise<StoredFile>;
  deleteFile(fileId: string): Promise<void>;
  getPrivateFile(fileId: string): Promise<{ bytes: Uint8Array; mimeType: string; filename: string }>;
}
```

Stored filename uses UUID plus allowed extension; never trust original path.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/storage/validation.test.ts
git add src/lib/validation/image.ts src/server/storage tests/unit/storage
git commit -m "feat: define secure image storage contract

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 3: Add asset metadata and ownership

**Files:**
- Create: `src/db/schema/assets.ts`
- Create: `src/db/schema/product-images.ts`
- Modify: `src/db/schema/index.ts`
- Create: `src/server/storage/asset-repository.ts`
- Create: `src/server/storage/product-image-service.ts`
- Test: `tests/integration/storage/assets.test.ts`
- Test: `tests/integration/storage/product-images.test.ts`

- [ ] **Write failing integration test**

Assert asset type `PRODUCT|PAYMENT_PROOF`, public flag, uploader, file metadata, `TEMPORARY|LINKED|CLEANUP_REQUIRED` state, and only uploader's unlinked private asset can be linked/removed. Assert product-image rows link product, nullable variant, asset, one primary image per product, deterministic sort order, and reordering cannot attach another product's asset.

- [ ] **Verify failure**

```bash
npm run test:integration -- tests/integration/storage/assets.test.ts
```

- [ ] **Implement schema/repository**

Use UUID internal ID, unique provider file ID, filenames, MIME, integer size, type, visibility, uploader FK, lifecycle status, created time. Repository exposes owner-scoped lookup and compare-and-set linking. Create `product_images` with product FK, nullable variant FK, asset FK, primary flag, and sort order. `ProductImageService` verifies admin, product/variant ownership, and PRODUCT/public asset type; setting a primary image clears the previous primary in the same transaction; reorder validates the complete product-owned ID set.

- [ ] **Generate migration, run, commit**

```bash
npm exec drizzle-kit generate
npm run test:integration -- tests/integration/storage/assets.test.ts tests/integration/storage/product-images.test.ts
git add src/db src/server/storage/asset-repository.ts src/server/storage/product-image-service.ts tests/integration/storage drizzle
git commit -m "feat: persist image asset metadata

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 4: Implement local and fake adapters

**Files:**
- Create: `src/server/storage/local-storage.ts`
- Create: `src/server/storage/fake-storage.ts`
- Create: `src/server/storage/factory.ts`
- Test: `tests/unit/storage/adapters.test.ts`

- [ ] **Write failing contract suite**

Run the same upload/get/delete assertions against fake and temporary-directory local adapters. Public and private uploads return matching metadata; private get returns exact bytes; deleted get fails.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/storage/adapters.test.ts
```

- [ ] **Implement adapters/factory**

Local storage separates `public/` and `private/`, prevents path traversal, and writes bytes atomically. Fake stores copies in a Map. Factory selects validated env and logs adapter name in non-test development.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/storage/adapters.test.ts
git add src/server/storage tests/unit/storage/adapters.test.ts
git commit -m "feat: add local storage adapters

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 5: Implement Google Drive adapter

**Files:**
- Create: `src/server/storage/google-drive-storage.ts`
- Test: `tests/unit/storage/google-drive-storage.test.ts`

- [ ] **Write failing adapter tests with mocked Drive client**

Assert OAuth client gets refresh token; upload targets correct folder; product upload creates `anyone/reader` permission; private upload never creates public permission; delete calls files.delete; private read uses `alt=media`.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/storage/google-drive-storage.test.ts
```

- [ ] **Implement adapter**

Inject a minimal Drive client for tests. Use `files.create` with folder parent and media body, then `permissions.create` only for public image. Do not persist/download webView links for proofs. Convert provider errors to `StorageProviderError` without credential/request body details.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/storage/google-drive-storage.test.ts
npm run typecheck
git add src/server/storage/google-drive-storage.ts tests/unit/storage/google-drive-storage.test.ts
git commit -m "feat: add Google Drive storage adapter

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 6: Add upload, removal, and private streaming services

**Files:**
- Create: `src/server/storage/upload-service.ts`
- Create: `src/app/api/uploads/payment-proof/route.ts`
- Create: `src/app/api/uploads/payment-proof/[assetId]/route.ts`
- Create: `src/app/api/admin/payment-proofs/[assetId]/route.ts`
- Create: `src/app/api/admin/images/route.ts`
- Create: `src/app/api/admin/images/[imageId]/route.ts`
- Create: `src/app/api/admin/images/reorder/route.ts`
- Test: `tests/integration/storage/routes.test.ts`

- [ ] **Write failing route tests**

Anonymous proof upload 401; invalid MIME/size 422; customer receives internal asset ID only; different customer cannot delete; admin private stream returns exact MIME and `Cache-Control: private, no-store`; customer stream 403; DB failure after provider upload invokes delete compensation. Admin can upload/link, set primary, reorder, and delete product images; product-image delete removes the database relation first, attempts provider deletion second, and returns success with a sanitized cleanup warning if provider deletion fails.

- [ ] **Verify failure**

```bash
npm run test:integration -- tests/integration/storage/routes.test.ts
```

- [ ] **Implement services/routes**

Parse multipart form data, validate before provider call, verify user/admin, persist metadata. Removal disables UI via client but server also owner-checks. If metadata persistence fails, delete provider file; if delete fails, log sanitized cleanup failure. Product image upload requires admin and creates product asset.

- [ ] **Run and commit**

```bash
npm run test:integration -- tests/integration/storage/routes.test.ts
npm run typecheck
git add src/server/storage/upload-service.ts src/app/api/uploads src/app/api/admin/images src/app/api/admin/payment-proofs tests/integration/storage/routes.test.ts
git commit -m "feat: expose authorized image operations

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 7: Write Google Drive credential guide

**Files:**
- Create: `docs/setup/google-drive.md`
- Modify: `docs/setup/environment.md`
- Verify: `.env.example`

- [ ] **Write exact guide**

Include these steps: create dedicated Google account; create Cloud project; enable Google Drive API; configure OAuth consent; create Desktop OAuth client; obtain one-time authorization code with scopes required for files the app manages; exchange for refresh token using Google's OAuth playground or a repository script; create `twinkle-products` and `twinkle-payment-proofs` folders; copy folder IDs from URLs; place five variables in `.env.local` and Vercel; keep product folder public only per-file and proof folder private; run provider smoke command; revoke/rotate credentials in Google Account/Cloud Console.

- [ ] **Add a safe connectivity script contract**

Document command:

```bash
npm run storage:check
```

Expected output contains folder access success but never prints token/client secret.

- [ ] **Verify secret placeholders only**

```bash
rg -n "GOOGLE_CLIENT_ID|GOOGLE_CLIENT_SECRET|GOOGLE_REFRESH_TOKEN|GOOGLE_PRODUCT_IMAGE_FOLDER_ID|GOOGLE_PAYMENT_PROOF_FOLDER_ID" .env.example docs/setup/google-drive.md
```

- [ ] **Run quality gate and commit**

```bash
npm test -- tests/unit/storage
npm run test:integration -- tests/integration/storage
npm run lint
npm run typecheck
git add docs/setup .env.example
git commit -m "docs: explain Google Drive configuration

Co-Authored-By: Claude <noreply@anthropic.com>"
```
