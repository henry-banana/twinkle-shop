# Cart and Checkout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a versioned persistent cart and an accessible checkout UI that survives authentication and submits a server-trusted order request exactly once.

**Architecture:** A reducer owns cart rules and a client provider persists a validated versioned envelope in localStorage. Checkout uses React Hook Form/Zod, reads public site settings, uploads proof through Feature 5, and creates the order through Feature 4.

**Tech Stack:** React, TypeScript, Zod, React Hook Form, localStorage, Testing Library, Vitest, Playwright.

---

## Owned files

```text
src/features/cart/*
src/features/checkout/*
src/components/checkout/*
src/app/(storefront)/cart/*
src/app/(storefront)/checkout/*
src/lib/validation/checkout.ts
tests/unit/cart/*
tests/unit/checkout/*
tests/e2e/cart-auth-checkout.spec.ts
```

Feature 4 owns order creation; Feature 5 owns proof upload. This plan consumes their typed clients.

### Task 1: Create Spec Kit plan/tasks

- [ ] Run `/speckit.plan` for `specs/003-cart-checkout`, recording the cart envelope, checkout form model, order request contract dependency, auth `returnTo`, invalid-item behavior, and upload state dependency.
- [ ] Run `/speckit.tasks`, retaining FR-CART-001..004 and FR-CHK-001..004 traceability.
- [ ] Verify and commit:

```bash
if rg -n "TBD|TODO|NEEDS CLARIFICATION" specs/003-cart-checkout; then exit 1; fi
git add specs/003-cart-checkout
git commit -m "docs: plan cart and checkout

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 2: Implement versioned cart domain

**Files:**
- Create: `src/features/cart/schema.ts`
- Create: `src/features/cart/reducer.ts`
- Create: `src/features/cart/storage.ts`
- Test: `tests/unit/cart/reducer.test.ts`
- Test: `tests/unit/cart/storage.test.ts`

- [ ] **Write failing reducer tests**

Test same product+variant merges quantity, different variants stay separate, quantity clamps to product max, decrement to zero removes, and invalid item removal preserves others.

```ts
const state = reduceCart(emptyCart, { type: "add", item: { productId: "p1", variantId: "v1", quantity: 1, maxQuantity: 3 } });
expect(reduceCart(state, { type: "add", item: { productId: "p1", variantId: "v1", quantity: 2, maxQuantity: 3 } }).items[0].quantity).toBe(3);
```

- [ ] **Write failing storage migration tests**

Assert valid version 1 loads, malformed JSON becomes empty cart, invalid single rows are dropped, and version 0 shape migrates without losing valid identities.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/cart
```

- [ ] **Implement cart schema/reducer/storage**

Canonical envelope:

```ts
export const cartEnvelopeSchema = z.object({
  version: z.literal(1),
  items: z.array(z.object({
    productId: z.string().uuid(),
    variantId: z.string().uuid().nullable(),
    quantity: z.number().int().min(1),
    maxQuantity: z.number().int().min(1),
    display: z.object({ name: z.string(), variantName: z.string().nullable(), unitPrice: z.number().int(), imageUrl: z.string().nullable() }),
  })),
});
```

Display price is explicitly cache-only. Storage key is `twinkle-cart:v1`.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/cart
git add src/features/cart tests/unit/cart
git commit -m "feat: add persistent cart domain

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 3: Add cart provider and UI

**Files:**
- Create: `src/features/cart/cart-provider.tsx`
- Create: `src/features/cart/use-cart.ts`
- Create: `src/features/cart/add-to-cart-form.tsx`
- Create: `src/features/cart/cart-page.tsx`
- Create: `src/app/(storefront)/cart/page.tsx`
- Modify: product detail composition point
- Test: `tests/unit/cart/cart-page.test.tsx`

- [ ] **Write failing UI tests**

Assert hydrate from localStorage, add same identity updates badge/quantity, increase/decrease/remove work, empty state links to shop, and toast copy is announced.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/cart/cart-page.test.tsx
```

- [ ] **Implement provider/UI**

Hydrate once on mount, persist after hydration, expose typed `add`, `setQuantity`, `remove`, `clear`, and `removeInvalid`. Do not read localStorage during server render. Add-to-cart validates variant and max. Cart subtotal uses cached integer display price and labels it informational until server confirmation.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/cart
npm run typecheck
git add src/features/cart 'src/app/(storefront)/cart' src/components/storefront tests/unit/cart
git commit -m "feat: add cart interaction and persistence

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 4: Define checkout model and settings query

**Files:**
- Create: `src/lib/validation/checkout.ts`
- Create: `src/features/checkout/types.ts`
- Create: `src/server/settings/public-settings.ts`
- Test: `tests/unit/checkout/schema.test.ts`

- [ ] **Write failing validation tests**

Assert pickup accepts null address; shipping requires detailed address; transfer requires uploaded asset ID before final order submission; account email is not accepted as mutable input; phone is normalized but retained as text.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/checkout/schema.test.ts
```

- [ ] **Implement discriminated checkout schema**

Use delivery enum `PICKUP|INNER_CITY|OUTER_CITY`, payment enum `COD|BANK_TRANSFER`, and a super-refinement for address/proof. The order request contains only recipient, phone, address, methods, item identities/quantities, `paymentProofAssetId`, and `idempotencyKey`; it contains no prices/totals/email/role.

- [ ] **Implement public settings query**

Return pickup address, fees, bank display fields, transfer instruction, optional QR configuration, and max upload size from centralized settings with safe seed defaults.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/checkout/schema.test.ts
git add src/lib/validation/checkout.ts src/features/checkout/types.ts src/server/settings tests/unit/checkout
git commit -m "feat: define checkout request and public settings

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 5: Build checkout form states

**Files:**
- Create: `src/components/checkout/customer-fields.tsx`
- Create: `src/components/checkout/delivery-methods.tsx`
- Create: `src/components/checkout/payment-methods.tsx`
- Create: `src/components/checkout/order-summary.tsx`
- Create: `src/features/checkout/checkout-form.tsx`
- Create: `src/app/(storefront)/checkout/page.tsx`
- Test: `tests/unit/checkout/checkout-form.test.tsx`

- [ ] **Write failing UI tests**

Test email read-only; pickup hides address; shipping reveals required address; delivery updates displayed fee; transfer reveals bank/proof panel; incomplete required upload disables submit; submitting label is `Đang tạo đơn…`; server failure preserves values and cart.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/checkout/checkout-form.test.tsx
```

- [ ] **Implement form**

Use React Hook Form and Zod resolver. Checkout page requires auth; unauthenticated requests redirect to `/login?returnTo=/checkout` without changing localStorage. Generate idempotency key using `crypto.randomUUID()` once per checkout attempt and retain it across retry until success/cancel.

- [ ] **Integrate typed proof/order clients**

Call `uploadPaymentProof` only for transfer and retain upload state/asset ID. Call `createOrder`. On unavailable items, show names and remove only selected invalid rows. Clear cart and rotate key only after success, then navigate to `/orders/{orderCode}/success`.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/checkout
npm run lint
npm run typecheck
git add src/components/checkout src/features/checkout 'src/app/(storefront)/checkout' tests/unit/checkout
git commit -m "feat: add resilient checkout form

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 6: Verify cart/auth/checkout E2E

**Files:**
- Create: `tests/e2e/cart-auth-checkout.spec.ts`

- [ ] **Write E2E scenarios**

```ts
test("cart survives registration and returns to checkout", async ({ page }) => {
  await page.goto("/shop");
  await page.getByRole("link", { name: /nơ đan len/i }).click();
  await page.getByRole("button", { name: /thêm vào giỏ/i }).click();
  await page.goto("/checkout");
  await expect(page).toHaveURL(/login\?returnTo=%2Fcheckout/);
  await page.getByRole("link", { name: /đăng ký/i }).click();
  // Fill unique account through a shared test helper.
  await expect(page).toHaveURL(/checkout/);
  await expect(page.getByText(/nơ đan len/i)).toBeVisible();
});
```

Add refresh persistence and 360px no-overflow tests.

- [ ] **Run E2E and full feature gate**

```bash
npm run test:e2e -- tests/e2e/cart-auth-checkout.spec.ts
npm test -- tests/unit/cart tests/unit/checkout
npm run lint
npm run typecheck
npm run build
```

- [ ] **Commit**

```bash
git add tests/e2e/cart-auth-checkout.spec.ts
git commit -m "test: cover cart authentication checkout flow

Co-Authored-By: Claude <noreply@anthropic.com>"
```
