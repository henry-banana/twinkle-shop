# Product Catalog and Admin Products Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace hard-coded products with an active, filterable catalog and an admin-managed product/variant lifecycle.

**Architecture:** Catalog pages call server-only product queries. Product write operations run through an admin-guarded service. Image relations depend on the `StorageService`/asset contract but this feature does not implement Google Drive.

**Tech Stack:** Next.js server components, Drizzle ORM, Zod, React Hook Form, Tailwind CSS, Vitest, PGlite integration tests.

---

## Owned files

```text
src/db/schema/catalog.ts
src/server/products/*
src/lib/validation/product.ts
src/components/storefront/*
src/components/admin/products/*
src/app/(storefront)/page.tsx
src/app/(storefront)/shop/*
src/app/(storefront)/products/[slug]/*
src/app/admin/products/*
src/app/api/admin/products/*
src/db/seed/products.ts
tests/unit/products/*
tests/integration/products/*
```

The integration owner exports schema and serializes migrations. Feature 5 owns `image_assets`, `product_images`, actual upload/provider code, and image linking/reordering. Until Feature 5 lands, catalog queries return an empty image list and storefront components render the specified placeholder. Product safe-deletion uses an injected `ProductReferenceChecker`; Feature 2 tests it with a fake, and Feature 4 wires the real order-item checker after the order schema exists.

### Task 1: Create Spec Kit plan/tasks

**Files:** `specs/002-product-catalog/{plan.md,research.md,data-model.md,contracts/products.openapi.yaml,quickstart.md,tasks.md}`

- [ ] Invoke `/speckit.plan` with active-only public catalog, bestseller correctness, category filtering, safe deletion, variant price override, availability, max quantity, and six corrected seed products.
- [ ] Invoke `/speckit.tasks`; verify FR-STO-001..004 and FR-ADM-PROD-001..004 map to tasks/tests.
- [ ] Run and commit:

```bash
if rg -n "TBD|TODO|NEEDS CLARIFICATION" specs/002-product-catalog; then exit 1; fi
git add specs/002-product-catalog
git commit -m "docs: plan product catalog

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 2: Add catalog schema and repository

**Files:**
- Create: `src/db/schema/catalog.ts`
- Modify: `src/db/schema/index.ts`
- Create: `src/server/products/repository.ts`
- Test: `tests/integration/products/repository.test.ts`

- [ ] **Write failing repository tests**

Seed active/inactive and bestseller/non-bestseller rows. Assert `listPublicProducts({ bestseller: true })` returns only active explicit bestsellers; category slug filters; inactive variants are omitted; product slug is unique.

```ts
const result = await repository.listPublicProducts({ bestseller: true });
expect(result.map((p) => p.name)).toEqual(["Nơ đan len"]);
```

- [ ] **Verify failure**

```bash
npm run test:integration -- tests/integration/products/repository.test.ts
```

- [ ] **Implement schema**

Create `product_categories`, `products`, and `product_variants`. Use integer `basePrice`/nullable integer `priceOverride`; enums `AVAILABLE|MADE_TO_ORDER|OUT_OF_STOCK`; booleans default safely; unique category/product slugs. Feature 5 adds `image_assets` and `product_images` after the storage contract exists.

- [ ] **Implement repository**

Export `listPublicProducts`, `getPublicProductBySlug`, `listAdminProducts`, `findProductForWrite`, and transaction-friendly insert/update helpers. Public functions apply active predicates in SQL.

- [ ] **Generate migration, test, commit**

```bash
npm exec drizzle-kit generate
npm run test:integration -- tests/integration/products/repository.test.ts
git add src/db src/server/products tests/integration/products drizzle
git commit -m "feat: add catalog persistence

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 3: Implement product validation and admin service

**Files:**
- Create: `src/lib/validation/product.ts`
- Create: `src/server/products/service.ts`
- Test: `tests/integration/products/service.test.ts`

- [ ] **Write failing tests**

Test create, edit, duplicate slug, variant override, delete never referenced, and deactivation when referenced by an order. Assert public input cannot set unrelated fields.

- [ ] **Verify failure**

```bash
npm run test:integration -- tests/integration/products/service.test.ts
```

- [ ] **Implement validation**

```ts
export const productInputSchema = z.object({
  name: z.string().trim().min(1).max(160),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(1),
  categoryId: z.string().uuid(),
  basePrice: z.number().int().nonnegative(),
  isActive: z.boolean(),
  isBestSeller: z.boolean(),
  availabilityStatus: z.enum(["AVAILABLE", "MADE_TO_ORDER", "OUT_OF_STOCK"]),
  maxQuantityPerOrder: z.number().int().min(1).max(99),
  variants: z.array(z.object({ id: z.string().uuid().optional(), name: z.string().trim().min(1), priceOverride: z.number().int().nonnegative().nullable(), isActive: z.boolean() })),
});
```

- [ ] **Implement service**

Every write calls `requireAdmin`. Creation/edit runs in a transaction. Define `ProductReferenceChecker = { hasOrderItems(productId: string): Promise<boolean> }` and inject it into the service. Feature 2 uses a fake returning `false` or `true` to test both delete paths; Feature 4 provides the Drizzle implementation against `order_items`. If referenced, return `PRODUCT_REFERENCED` and offer deactivation. Do not delete history.

- [ ] **Run and commit**

```bash
npm run test:integration -- tests/integration/products/service.test.ts
npm run typecheck
git add src/lib/validation/product.ts src/server/products/service.ts tests/integration/products/service.test.ts
git commit -m "feat: implement admin product rules

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 4: Seed corrected prototype data

**Files:**
- Create: `src/db/seed/products.ts`
- Create: `src/db/seed/index.ts`
- Test: `tests/integration/products/seed.test.ts`

- [ ] **Write failing seed test**

Assert six products, exactly two explicit bestsellers, and categories: `Phụ kiện`, `Hoa len`, `Thú bông`, `Đồ trang trí`. Assert `Bó Hoa Anh Đào Mộng Mơ` is `Hoa len` and `Chậu Tulip Chữa Lành` is `Đồ trang trí`.

- [ ] **Verify failure**

```bash
npm run test:integration -- tests/integration/products/seed.test.ts
```

- [ ] **Implement idempotent seed**

Upsert categories/products by slug. Include prototype names, integer VND prices, descriptions, bestseller states, and five color variants for `Nơ đan len`. Keep external prototype URLs only as migration source metadata until images are uploaded through Feature 5.

- [ ] **Run and commit**

```bash
npm run test:integration -- tests/integration/products/seed.test.ts
git add src/db/seed tests/integration/products/seed.test.ts
git commit -m "feat: seed Twinkle Heart catalog

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 5: Build storefront catalog

**Files:**
- Create: `src/components/storefront/product-card.tsx`
- Create: `src/components/storefront/product-grid.tsx`
- Create: `src/components/storefront/category-filter.tsx`
- Create: `src/components/storefront/product-gallery.tsx`
- Create: `src/app/(storefront)/page.tsx`
- Create: `src/app/(storefront)/shop/page.tsx`
- Create: `src/app/(storefront)/products/[slug]/page.tsx`
- Test: `tests/unit/products/product-grid.test.tsx`

- [ ] **Write failing component test**

Render empty and populated grids. Assert explicit empty copy, cards show name/price/availability, broken/missing image has labeled placeholder, and only passed bestsellers appear in homepage section.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/products/product-grid.test.tsx
```

- [ ] **Implement storefront**

Use server components for queries and URL search params `category` and `bestseller`. Product detail requires a selected active variant before add-to-cart; quantity max comes from product. Format with `Intl.NumberFormat("vi-VN")`. Preserve coquette palette with restrained CSS and semantic controls.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/products/product-grid.test.tsx
npm run lint
npm run typecheck
git add 'src/app/(storefront)' src/components/storefront tests/unit/products
git commit -m "feat: render database-backed storefront

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 6: Build admin product APIs and UI

**Files:**
- Create: `src/app/api/admin/products/route.ts`
- Create: `src/app/api/admin/products/[id]/route.ts`
- Create: `src/components/admin/products/product-form.tsx`
- Create: `src/components/admin/products/product-table.tsx`
- Create: `src/app/admin/products/page.tsx`
- Create: `src/app/admin/products/new/page.tsx`
- Create: `src/app/admin/products/[id]/page.tsx`
- Test: `tests/integration/products/admin-routes.test.ts`
- Test: `tests/unit/products/product-form.test.tsx`

- [ ] **Write failing tests**

Customer POST returns 403. Admin create returns 201. Duplicate slug returns field error. Referenced delete returns 409 `PRODUCT_REFERENCED`; deactivate succeeds. Form disables with `Đang lưu…` and preserves valid values on server error.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/products/product-form.test.tsx
npm run test:integration -- tests/integration/products/admin-routes.test.ts
```

- [ ] **Implement API/UI**

Route handlers validate JSON and delegate to service. Admin pages call `requireAdmin`. Table includes name/category/price/active/bestseller/availability/updated time and pagination. Destructive delete requires confirmation; referenced products show deactivation action.

- [ ] **Run quality gate and commit**

```bash
npm test -- tests/unit/products
npm run test:integration -- tests/integration/products
npm run lint
npm run typecheck
npm run build
git add src/app/api/admin/products src/app/admin/products src/components/admin/products tests
git commit -m "feat: add admin product management

Co-Authored-By: Claude <noreply@anthropic.com>"
```
