# Storefront UX Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make cart actions, Vietnamese typography, homepage support content, and chatbot onboarding clear enough for customers to understand without prior guidance.

**Architecture:** Keep the existing cart context and deterministic chatbot pipeline. Add presentation-only client components for cart feedback/badge, configure a Vietnamese-capable serif through `next/font`, enrich the existing homepage anchors, and seed a stable greeting intent that suggested-question buttons submit through the current API.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM, Neon/PGlite, Vitest, Testing Library, Playwright.

## Global Constraints

- FAQ and contact remain homepage sections; do not create new routes.
- Use only the existing Instagram contact destination.
- Chatbot answers remain deterministic and approved; do not add an LLM.
- Body copy stays Geist; serif headings must have Vietnamese glyph coverage.
- No database migration or new environment variable.
- Preserve keyboard access, polite announcements, reduced-motion support, and the existing pink/cream design system.

---

### Task 1: Vietnamese typography and homepage support sections

**Files:**

- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/app/(storefront)/page.tsx`
- Modify: `tests/e2e/smoke.spec.ts`

**Interfaces:**

- Produces: CSS variable `--font-heading-serif` bound to Tailwind's `--font-serif` token.
- Produces: homepage anchors `#faq` and `#contact` with `scroll-mt-24` and customer-facing CTA content.

- [ ] **Step 1: Extend the production smoke test first**

Add assertions that the FAQ section exposes headings for payment, delivery, and custom orders; the contact section exposes a visible `Nhắn qua Instagram` link; clicking FAQ/contact leaves each target visible below the sticky header; and the hero heading's computed font family contains the configured serif name rather than `ui-serif`.

```ts
const hero = page.getByRole("heading", { level: 1 });
await expect(hero).toHaveCSS("font-family", /Lora/i);
await expect(page.getByRole("heading", { name: "Thanh toán thế nào?" })).toBeVisible();
await expect(page.getByRole("link", { name: "Nhắn qua Instagram" })).toBeVisible();
```

- [ ] **Step 2: Run RED**

Run: `$env:E2E_PRODUCTION='1'; npx playwright test tests/e2e/smoke.spec.ts --workers=1`

Expected: FAIL because the current heading uses `ui-serif`, the expanded FAQ headings do not exist, and contact has no explicit CTA link.

- [ ] **Step 3: Implement typography and homepage content**

Use `Lora` from `next/font/google` with `subsets: ["latin", "vietnamese"]`, expose `--font-heading-serif`, and map Tailwind `--font-serif` to it. Expand the current native `details` list to the approved topics, add `scroll-mt-24` to both anchor sections, and use the existing Instagram URL for a styled `Nhắn qua Instagram` link.

- [ ] **Step 4: Run GREEN**

Run the same focused Playwright smoke test against a fresh production build/start and confirm PASS at desktop and 360 px.

- [ ] **Step 5: Commit**

```powershell
git add -- src/app/layout.tsx src/app/globals.css 'src/app/(storefront)/page.tsx' tests/e2e/smoke.spec.ts
git commit -m "feat: clarify storefront support content"
```

### Task 2: Visible cart confirmation and header quantity badge

**Files:**

- Create: `src/components/storefront/cart-link.tsx`
- Modify: `src/components/storefront/site-header.tsx`
- Modify: `src/features/cart/add-to-cart-form.tsx`
- Modify: `tests/e2e/storefront.spec.ts`
- Create: `tests/unit/cart/add-to-cart-form.test.tsx`

**Interfaces:**

- `CartLink(): JSX.Element` consumes `useCart()` and renders total quantity after hydration.
- `AddToCartForm` retains its current props and displays an action-local confirmation string.

- [ ] **Step 1: Write failing cart UI tests**

Render `AddToCartForm` inside `CartProvider`, select a variant, click `Thêm vào giỏ`, and assert the visible `role="status"` text contains the product and variant. Extend Playwright to assert the button temporarily reads `Đã thêm ✓` and the header link has accessible name `Giỏ hàng, 1 sản phẩm`.

```tsx
await user.click(screen.getByRole("radio", { name: "Hồng Dâu Tây" }));
await user.click(screen.getByRole("button", { name: "Thêm vào giỏ" }));
expect(screen.getByRole("status")).toHaveTextContent(
  "Đã thêm Nơ đan len – Hồng Dâu Tây vào giỏ.",
);
```

- [ ] **Step 2: Run RED**

Run: `npx vitest run tests/unit/cart/add-to-cart-form.test.tsx`

Expected: FAIL because there is no visible status region or confirmed button state.

- [ ] **Step 3: Implement minimal cart feedback**

Store the latest confirmation in `AddToCartForm`, reset it when variant/quantity changes, and clear the temporary button state with a cleanup-safe timer. Create `CartLink` as a client component, derive `totalQuantity` with `state.items.reduce`, hide the numeric badge until hydration, and preserve the existing `/cart` route.

- [ ] **Step 4: Run GREEN and accessibility checks**

Run the focused unit test and the storefront E2E test. Confirm the status is visible, announced politely, the badge is not color-only, and repeated adds report the submitted quantity.

- [ ] **Step 5: Commit**

```powershell
git add -- src/components/storefront/cart-link.tsx src/components/storefront/site-header.tsx src/features/cart/add-to-cart-form.tsx tests/unit/cart/add-to-cart-form.test.tsx tests/e2e/storefront.spec.ts
git commit -m "feat: show cart action feedback"
```

### Task 3: Chatbot greeting and suggested questions

**Files:**

- Modify: `src/db/seed/chatbot.ts`
- Modify: `src/components/chatbot/chat-widget.tsx`
- Modify: `tests/integration/chatbot/matcher.test.ts`
- Modify: `tests/e2e/storefront.spec.ts`

**Interfaces:**

- Adds stable seed intent `greeting` with approved greeting alternatives.
- Adds presentation constant `suggestedQuestions: readonly string[]` submitted through existing `send(text)`.

- [ ] **Step 1: Write failing greeting and suggestion tests**

Extend the matcher integration test to query `hi` after `seedChatbot(db)` and expect `MATCHED` plus the approved welcome answer. Extend E2E to open an empty widget, click `Phí giao hàng là bao nhiêu?`, and observe both the user message and matched answer.

```ts
const result = await matcher.query({
  question: "hi",
  sessionId: crypto.randomUUID(),
});
expect(result.result).toBe("MATCHED");
expect(result.answer).toMatch(/xin chào|chào bạn/i);
```

- [ ] **Step 2: Run RED**

Run: `npx vitest run tests/integration/chatbot/matcher.test.ts`

Expected: FAIL because `hi` currently returns `FALLBACK`.

- [ ] **Step 3: Implement greeting seed and chips**

Add `greeting` with alternatives `hi`, `hello`, `xin chào`, and `chào shop`, an answer that names supported topics, and priority below exact transactional intents. Render suggested questions only when `messages.length === 0`; each is a real button calling `void send(suggestion)` and disabled while sending.

- [ ] **Step 4: Seed Neon and run GREEN**

Run: `npm run db:seed`

Then run the focused matcher test and chatbot E2E. Confirm Neon contains five active stable intents, `hi` matches, a suggestion uses the API path, and an unknown question still returns fallback.

- [ ] **Step 5: Commit**

```powershell
git add -- src/db/seed/chatbot.ts src/components/chatbot/chat-widget.tsx tests/integration/chatbot/matcher.test.ts tests/e2e/storefront.spec.ts
git commit -m "feat: guide chatbot conversations"
```

### Task 4: Full production verification and handoff

**Files:**

- Verify only; modify tests only if a newly reproduced product defect requires a separate RED/GREEN cycle.

**Interfaces:**

- Consumes all deliverables from Tasks 1–3.
- Produces a running production server at `http://localhost:3000` for manual review.

- [ ] **Step 1: Run static and automated gates**

```powershell
npm test
npm run lint
npm run typecheck
npm run format:check
npm run build
```

Expected: all commands exit 0.

- [ ] **Step 2: Start production and run full E2E**

Start `npm run start`, wait for HTTP 200, then run:

```powershell
$env:E2E_PRODUCTION='1'
npx playwright test --workers=1
```

Expected: all accessibility, smoke, storefront, chatbot, and admin tests pass with zero failures.

- [ ] **Step 3: Inspect final state**

Confirm no secret or `.env` is staged, `git diff --check` is clean, the production log has no uncaught exception, and only intended source/test/doc files changed.

- [ ] **Step 4: Leave production server running for user review**

Verify `http://localhost:3000` returns HTTP 200 and report the URL. Do not push or deploy without a separate explicit request.
