# Async UX and Final Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete all loading, error, recovery, accessibility, responsive, security, provider-setup, E2E, and production readiness requirements across the integrated MVP.

**Architecture:** Route-level boundaries isolate failures; shared focused UI primitives standardize async states without hiding domain errors. Playwright drives the complete customer/admin journeys, while security and production checks prove server trust and fail-fast configuration.

**Tech Stack:** Next.js, React, Tailwind CSS, Playwright, Vitest, Testing Library, axe-compatible accessibility checks, Vercel build/runtime configuration.

---

## Owned files

```text
src/app/**/loading.tsx
src/app/**/error.tsx
src/components/ui/async/*
src/components/ui/feedback/*
src/components/ui/image/*
src/app/globals.css
tests/e2e/*
tests/accessibility/*
docs/setup/deployment.md
docs/setup/database.md
docs/setup/environment.md
README.md
```

Cross-feature fixes require temporary ownership approval from the affected feature owner.

### Task 1: Create Spec Kit plan/tasks

- [ ] Run `/speckit.plan` for Feature 008 with a screen/state matrix, error-boundary map, upload state machine, accessibility checklist, responsive viewport list, rate-limit limitations, full E2E matrix, security checks, and deployment runbook.
- [ ] Run `/speckit.tasks`; trace UX sections 7.1..7.14, NFR-001..008, security hardening, and definition of done.
- [ ] Verify/commit:

```bash
if rg -n "TBD|TODO|NEEDS CLARIFICATION" specs/008-async-integration; then exit 1; fi
git add specs/008-async-integration
git commit -m "docs: plan final integration and recovery

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 2: Add shared async and feedback primitives

**Files:**
- Create: `src/components/ui/async/skeleton.tsx`
- Create: `src/components/ui/async/empty-state.tsx`
- Create: `src/components/ui/async/error-state.tsx`
- Create: `src/components/ui/async/submit-button.tsx`
- Create: `src/components/ui/feedback/toast-provider.tsx`
- Test: `tests/unit/ui/async-states.test.tsx`

- [ ] **Write failing tests**

Skeleton is hidden from accessibility tree but container has status label; error has retry button; submit button preserves width/disabled and displays action text; toast uses polite live region; critical error primitive is inline.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/ui/async-states.test.tsx
```

- [ ] **Implement minimal primitives**

Use semantic status/live regions, focus retry/error summary when appropriate, and no full-screen spinner primitive. Components accept className but own no domain fetching.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/ui
npm run typecheck
git add src/components/ui tests/unit/ui
git commit -m "feat: standardize async interface states

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 3: Add route skeletons and error boundaries

**Files:**
- Create loading/error files for storefront product grid/detail, account orders, admin products/orders/chatbot/analytics.
- Test: `tests/unit/ui/route-states.test.tsx`

- [ ] **Write failing tests**

Each required route skeleton approximates card/table/detail layout and error state exposes reset/retry. Admin and chatbot boundary errors do not replace global storefront shell.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/ui/route-states.test.tsx
```

- [ ] **Implement boundaries**

Use route segments for isolation. Preserve header/footer where possible. Empty states remain inside page components, not `error.tsx`.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/ui
npm run lint
npm run typecheck
git add src/app tests/unit/ui/route-states.test.tsx
git commit -m "feat: add route loading and recovery boundaries

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 4: Complete image upload state machine

**Files:**
- Create: `src/components/ui/image/image-upload.tsx`
- Create: `src/components/ui/image/safe-image.tsx`
- Integrate into checkout and product admin
- Test: `tests/unit/ui/image-upload.test.tsx`

- [ ] **Write failing tests**

Cover empty, selected/validating, invalid type/size, uploading, server processing (`Đang lưu ảnh…`), success preview/replace/remove, failure retry, removal disabled/restore on failure, image reserved space/fallback, and reduced motion.

- [ ] **Verify failure**

```bash
npm test -- tests/unit/ui/image-upload.test.tsx
```

- [ ] **Implement state machine**

Use discriminated states `empty|validating|uploading|processing|success|error|removing`. Do not show fake percentages. Preserve preview via object URL and revoke on replacement/unmount. Required transfer blocks order submit unless `success` with asset ID.

- [ ] **Run and commit**

```bash
npm test -- tests/unit/ui/image-upload.test.tsx
npm run typecheck
git add src/components/ui/image src/features/checkout src/components/admin/products tests/unit/ui/image-upload.test.tsx
git commit -m "feat: complete image upload recovery states

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 5: Apply accessible responsive brand system

**Files:**
- Modify: `src/app/globals.css`
- Modify: root/customer/admin layouts and shared navigation/footer
- Test: `tests/accessibility/components.test.tsx`

- [ ] **Write failing accessibility tests**

Assert labeled form controls, named icon buttons, visible focus class, no status by color alone, and reduced-motion media query. Add static contrast token assertions for primary foreground/background pairs.

- [ ] **Verify failure**

```bash
npm test -- tests/accessibility/components.test.tsx
```

- [ ] **Implement design tokens and layouts**

Use CSS variables for pastel surfaces/foreground/accent/error/success, Quicksand plus decorative heading font with fallbacks, restrained card/bow decoration, no persistent particle canvas, no universal `*` transitions. Add `@media (prefers-reduced-motion: reduce)` disabling nonessential motion. Admin uses responsive cards or controlled `overflow-x-auto` tables.

- [ ] **Run and commit**

```bash
npm test -- tests/accessibility
npm run lint
npm run typecheck
git add src/app src/components tests/accessibility
git commit -m "feat: refine accessible Twinkle Heart design system

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 6: Add security and abuse-protection verification

**Files:**
- Create/Modify: rate-limit modules for login/register/order/chatbot
- Create: `tests/integration/security/authorization.test.ts`
- Create: `tests/integration/security/validation.test.ts`
- Create: `docs/setup/security-limitations.md`

- [ ] **Write failing security tests**

Direct admin endpoints deny customer; order ownership cannot be bypassed by IDs; browser price ignored; public registration role injection ignored/rejected; upload MIME/size enforced server-side; error JSON has no stack; log capture has no password/token/Drive credential/proof bytes; repeated auth/order/chatbot calls return 429.

- [ ] **Verify failure**

```bash
npm run test:integration -- tests/integration/security
```

- [ ] **Implement bounded protection**

Use a small interface with in-memory development/test adapter and document serverless non-global limitation. Key login/register/order/chatbot separately, hash IP/session identifiers before persistence/logging, set conservative windows, and keep rate limiter replaceable. Do not claim distributed guarantees.

- [ ] **Run and commit**

```bash
npm run test:integration -- tests/integration/security
npm run typecheck
git add src/server tests/integration/security docs/setup/security-limitations.md
git commit -m "feat: harden MVP trust boundaries

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 7: Complete database, environment, and deployment documentation

**Files:**
- Create/Modify: `docs/setup/database.md`
- Create/Modify: `docs/setup/environment.md`
- Create: `docs/setup/deployment.md`
- Create/Modify: `README.md`
- Verify: `.env.example`, `docs/setup/google-drive.md`

- [ ] **Write database guide**

Exact sequence: create Neon project; copy pooled connection string to `DATABASE_URL`; set `DATABASE_ADAPTER=neon`; run migration command; run seed with admin credentials from environment; verify connection; explain PGlite local mode; never use production push; rotate database password and update Vercel.

- [ ] **Write Vercel guide**

Exact sequence: import GitHub repository; framework Next.js; add Production/Preview variables; set Neon/Drive adapters; deploy; run migration/seed from trusted local/CI; execute health/storage checks; smoke register/catalog/order/admin/chatbot/analytics; rollback deployment and migration policy. Explicitly note selected plan/service policy must remain appropriate for the user's demo usage.

- [ ] **Write README quick start**

Commands:

```bash
cp .env.example .env.local
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Link all setup guides and test/build commands.

- [ ] **Verify docs and placeholders**

```bash
rg -n "DATABASE_URL|AUTH_SECRET|GOOGLE_REFRESH_TOKEN|Vercel|db:migrate|db:seed" .env.example README.md docs/setup
if rg -n "TBD|TODO|FIXME" README.md docs/setup .env.example; then exit 1; fi
```

- [ ] **Commit**

```bash
git add .env.example README.md docs/setup package.json
git commit -m "docs: add repeatable MVP setup and deployment

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 8: Run complete Playwright journey suite

**Files:**
- Create: `tests/e2e/auth.spec.ts`
- Consolidate/verify: catalog, cart-checkout, orders, storage, chatbot, admin, responsive specs
- Create: `tests/e2e/helpers/*`

- [ ] **Write/complete ten required journeys**

1. Browse/add/register/return checkout.
2. COD order exactly once and cart clear.
3. Transfer proof upload/order.
4. Order failure retains cart/form.
5. Customer sees only own orders.
6. Customer denied admin.
7. Admin manages product and status.
8. Chat matched/fallback/error retry.
9. Refresh preserves cart/session.
10. Customer flows at 360px have no document horizontal overflow.

Use test factories/seeds, not test ordering. Capture console errors and fail on unexpected errors.

- [ ] **Run Playwright**

```bash
npm run test:e2e
```

Expected: all required journeys pass on configured Chromium project.

- [ ] **Commit**

```bash
git add tests/e2e playwright.config.ts
git commit -m "test: verify complete MVP journeys

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 9: Final quality and production gate

- [ ] **Run all checks**

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:integration
npm run test:e2e
npm run build
```

Expected: all exit zero.

- [ ] **Run production fail-fast checks**

Start/build with production plus local adapters and expect clear configuration failure. Then provide syntactically valid test Neon/Drive env in an authorized environment and expect configuration validation to pass without printing values.

- [ ] **Scan for secrets and unresolved markers**

```bash
if rg -n "TBD|TODO|FIXME|NEEDS CLARIFICATION" src tests specs docs README.md .env.example; then exit 1; fi
git ls-files | rg "(^|/)\.env($|\.)" | rg -v "\.env\.example$" && exit 1 || true
```

- [ ] **Request independent code and security reviews**

Review correctness, authorization, ownership, price boundary, uploads, idempotency, sensitive logging, recovery states, and unnecessary complexity. Fix confirmed findings and rerun affected plus full checks.

- [ ] **Commit only if verification fixes changed files**

```bash
git add src tests specs docs README.md .env.example package.json package-lock.json
git commit -m "chore: complete MVP production readiness

Co-Authored-By: Claude <noreply@anthropic.com>"
```
