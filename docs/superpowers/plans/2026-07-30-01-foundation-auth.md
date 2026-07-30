# Foundation and Authentication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the database/configuration foundation and secure credentials-based customer/admin authentication used by every later feature.

**Architecture:** Zod validates environment and auth inputs. Drizzle repositories run against Neon in deployed environments and PGlite in development/tests. Opaque session tokens are hashed in the database; only secure cookies contain raw tokens.

**Tech Stack:** Next.js App Router, TypeScript, Drizzle ORM, Neon, PGlite, Zod, bcryptjs, React Hook Form, Vitest, Testing Library.

---

## File map and ownership

Create or own:

```text
drizzle.config.ts                         Drizzle migration configuration
src/lib/env/schema.ts                     Environment schema and adapter policy
src/lib/env/server.ts                     Cached server-only validated environment
src/lib/contracts/api.ts                  Shared success/error result types
src/lib/validation/auth.ts                Registration/login schemas
src/db/client.ts                          Database adapter selection
src/db/migrate.ts                         Repeatable migration runner
src/db/schema/auth.ts                     User/session tables and auth enums
src/db/schema/settings.ts                 Site setting table
src/db/schema/index.ts                    Integration-owner schema export
src/server/auth/password.ts               Password hash/verify
src/server/auth/session-token.ts          Raw token generation/hash
src/server/auth/session-repository.ts     Session persistence
src/server/auth/user-repository.ts        User persistence
src/server/auth/service.ts                Register/login/logout orchestration
src/server/auth/current-user.ts           Cookie/session lookup and guards
src/app/api/auth/register/route.ts         Registration endpoint
src/app/api/auth/login/route.ts            Login endpoint
src/app/api/auth/logout/route.ts           Logout endpoint
src/app/api/auth/session/route.ts          Current session endpoint
src/features/auth/*                        Forms and auth client behavior
src/app/(auth)/*                           Login/register pages
src/app/account/page.tsx                   Account shell
tests/unit/auth/*                          Pure auth tests
tests/integration/auth/*                   Repository/API integration tests
.env.example                               Safe configuration template
docs/setup/environment.md                  Credential overview
docs/setup/database.md                     Neon/PGlite instructions
```

Only the integration owner edits `package.json`, lockfile, and `src/db/schema/index.ts`.

### Task 1: Produce Spec Kit planning artifacts

**Files:**
- Create/Modify: `specs/001-foundation-auth/plan.md`
- Create: `specs/001-foundation-auth/research.md`
- Create: `specs/001-foundation-auth/data-model.md`
- Create: `specs/001-foundation-auth/contracts/auth.openapi.yaml`
- Create: `specs/001-foundation-auth/quickstart.md`
- Create/Modify: `specs/001-foundation-auth/tasks.md`

- [ ] **Step 1: Invoke the installed `/speckit.plan` command for Feature 001**

Provide:

```text
Use the approved system design. Resolve bcryptjs, opaque database sessions, PGlite test adapter, Neon production adapter, Zod environment validation, API response contracts, and immediate post-registration sign-in. Record user/session/site-setting data models and /api/auth contracts. No email verification, recovery, or OAuth.
```

Expected: plan, research, data model, contracts, and quickstart contain no unresolved clarification.

- [ ] **Step 2: Invoke `/speckit.tasks` and reconcile it with this plan**

Expected: `tasks.md` orders environment/database before services, services before routes/forms, and contains tests for FR-AUTH-001..004 and admin denial.

- [ ] **Step 3: Validate and commit planning artifacts**

```bash
if rg -n "TBD|TODO|NEEDS CLARIFICATION" specs/001-foundation-auth; then exit 1; fi
git add specs/001-foundation-auth
git commit -m "docs: plan foundation and authentication

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 2: Validate environment and choose database adapter

**Files:**
- Create: `src/lib/env/schema.ts`
- Create: `src/lib/env/server.ts`
- Create: `tests/unit/env/schema.test.ts`
- Create: `.env.example`
- Create: `docs/setup/environment.md`

- [ ] **Step 1: Write failing environment-policy tests**

```ts
// tests/unit/env/schema.test.ts
import { parseServerEnv } from "@/lib/env/schema";

it("allows local adapters outside production", () => {
  expect(parseServerEnv({ NODE_ENV: "development", DATABASE_ADAPTER: "pglite", STORAGE_ADAPTER: "local", AUTH_SECRET: "a".repeat(32), NEXT_PUBLIC_APP_URL: "http://localhost:3000" }).DATABASE_ADAPTER).toBe("pglite");
});

it("rejects local adapters on Vercel", () => {
  expect(() => parseServerEnv({ NODE_ENV: "production", VERCEL: "1", DATABASE_ADAPTER: "pglite", STORAGE_ADAPTER: "local", AUTH_SECRET: "a".repeat(32), NEXT_PUBLIC_APP_URL: "https://example.vercel.app" })).toThrow(/Neon.*Google Drive/i);
});
```

- [ ] **Step 2: Run to verify failure**

```bash
npm test -- tests/unit/env/schema.test.ts
```

Expected: FAIL because `parseServerEnv` does not exist.

- [ ] **Step 3: Implement strict environment parsing**

```ts
// src/lib/env/schema.ts
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  VERCEL: z.string().optional(),
  DATABASE_ADAPTER: z.enum(["neon", "pglite"]).default("pglite"),
  STORAGE_ADAPTER: z.enum(["google-drive", "local"]).default("local"),
  DATABASE_URL: z.string().url().optional(),
  AUTH_SECRET: z.string().min(32),
  NEXT_PUBLIC_APP_URL: z.string().url(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REFRESH_TOKEN: z.string().optional(),
  GOOGLE_PRODUCT_IMAGE_FOLDER_ID: z.string().optional(),
  GOOGLE_PAYMENT_PROOF_FOLDER_ID: z.string().optional(),
  ADMIN_SEED_EMAIL: z.string().email().optional(),
  ADMIN_SEED_PASSWORD: z.string().min(12).optional(),
  LOCAL_STORAGE_PATH: z.string().default(".local/storage"),
});

export type ServerEnv = z.infer<typeof schema>;

export function parseServerEnv(input: Record<string, string | undefined>): ServerEnv {
  const value = schema.parse(input);
  const deployed = value.NODE_ENV === "production" || value.VERCEL === "1";
  if (deployed && (value.DATABASE_ADAPTER !== "neon" || value.STORAGE_ADAPTER !== "google-drive")) throw new Error("Production requires Neon and Google Drive adapters");
  if (value.DATABASE_ADAPTER === "neon" && !value.DATABASE_URL) throw new Error("DATABASE_URL is required for Neon");
  const drive = [value.GOOGLE_CLIENT_ID, value.GOOGLE_CLIENT_SECRET, value.GOOGLE_REFRESH_TOKEN, value.GOOGLE_PRODUCT_IMAGE_FOLDER_ID, value.GOOGLE_PAYMENT_PROOF_FOLDER_ID];
  if (value.STORAGE_ADAPTER === "google-drive" && drive.some((item) => !item)) throw new Error("All Google Drive variables are required");
  return value;
}
```

Create `src/lib/env/server.ts` with `import "server-only"`, call `parseServerEnv(process.env)`, and export one cached `env` value.

- [ ] **Step 4: Create safe `.env.example` and environment guide**

`.env.example`:

```dotenv
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
AUTH_SECRET=replace-with-at-least-32-random-characters
DATABASE_ADAPTER=pglite
DATABASE_URL=
STORAGE_ADAPTER=local
LOCAL_STORAGE_PATH=.local/storage
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REFRESH_TOKEN=
GOOGLE_PRODUCT_IMAGE_FOLDER_ID=
GOOGLE_PAYMENT_PROOF_FOLDER_ID=
ADMIN_SEED_EMAIL=
ADMIN_SEED_PASSWORD=
```

`docs/setup/environment.md` must state: copy to `.env.local`, generate `AUTH_SECRET` with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`, never prefix a secret with `NEXT_PUBLIC_`, and use Vercel project settings for deployed values.

- [ ] **Step 5: Run and commit**

```bash
npm test -- tests/unit/env/schema.test.ts
npm run typecheck
git add .env.example src/lib/env tests/unit/env docs/setup/environment.md
git commit -m "feat: validate runtime environment policy

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 3: Add auth schema and database clients

**Files:**
- Create: `src/db/schema/auth.ts`
- Create: `src/db/schema/settings.ts`
- Modify: `src/db/schema/index.ts`
- Create: `src/db/client.ts`
- Create: `src/db/migrate.ts`
- Create: `drizzle.config.ts`
- Test: `tests/integration/auth/schema.test.ts`

- [ ] **Step 1: Write a failing database schema test**

```ts
import { createTestDatabase } from "@/db/client";
import { users } from "@/db/schema";

it("defaults new users to CUSTOMER and enforces unique normalized email", async () => {
  const db = await createTestDatabase();
  const [user] = await db.insert(users).values({ name: "Lan", email: "lan@example.com", passwordHash: "hash" }).returning();
  expect(user.role).toBe("CUSTOMER");
  await expect(db.insert(users).values({ name: "Other", email: "lan@example.com", passwordHash: "hash" })).rejects.toThrow();
});
```

- [ ] **Step 2: Run to verify failure**

```bash
npm run test:integration -- tests/integration/auth/schema.test.ts
```

Expected: FAIL because client/schema modules do not exist.

- [ ] **Step 3: Implement schema**

Define PostgreSQL enums and tables with UUID primary keys:

```ts
export const userRole = pgEnum("user_role", ["CUSTOMER", "ADMIN"]);
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").default("CUSTOMER").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
```

`site_settings` uses a varchar primary key, JSONB value, timestamps, and nullable updater FK.

- [ ] **Step 4: Implement Neon and PGlite client factories**

`src/db/client.ts` exports `getDatabase()` selected from validated env and `createTestDatabase()` that creates a fresh PGlite database and applies migrations. `src/db/migrate.ts` loads the selected database and applies generated files from `drizzle/`, exiting nonzero on failure without logging the connection string. Keep adapter construction server-only.

- [ ] **Step 5: Generate migration and run test**

```bash
npm exec drizzle-kit generate
npm run test:integration -- tests/integration/auth/schema.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add drizzle.config.ts src/db drizzle tests/integration/auth/schema.test.ts
git commit -m "feat: add identity database foundation

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 4: Implement password and session primitives

**Files:**
- Create: `src/server/auth/password.ts`
- Create: `src/server/auth/session-token.ts`
- Test: `tests/unit/auth/password.test.ts`
- Test: `tests/unit/auth/session-token.test.ts`

- [ ] **Step 1: Write failing primitive tests**

```ts
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSessionToken, hashSessionToken } from "@/server/auth/session-token";

it("hashes and verifies without returning plaintext", async () => {
  const hash = await hashPassword("correct horse battery staple");
  expect(hash).not.toContain("correct horse");
  await expect(verifyPassword("correct horse battery staple", hash)).resolves.toBe(true);
});

it("creates an opaque token and deterministic SHA-256 hash", () => {
  const token = createSessionToken();
  expect(token.length).toBeGreaterThanOrEqual(32);
  expect(hashSessionToken(token)).toMatch(/^[a-f0-9]{64}$/);
});
```

- [ ] **Step 2: Verify failure**

```bash
npm test -- tests/unit/auth
```

- [ ] **Step 3: Implement primitives**

Use `bcryptjs` with cost 12. Use `crypto.randomBytes(32).toString("base64url")` and SHA-256 hex hashing. Export only the four tested functions.

- [ ] **Step 4: Run and commit**

```bash
npm test -- tests/unit/auth
npm run typecheck
git add src/server/auth/password.ts src/server/auth/session-token.ts tests/unit/auth
git commit -m "feat: add password and session token primitives

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 5: Implement auth validation, repositories, and service

**Files:**
- Create: `src/lib/validation/auth.ts`
- Create: `src/server/auth/user-repository.ts`
- Create: `src/server/auth/session-repository.ts`
- Create: `src/server/auth/service.ts`
- Test: `tests/integration/auth/service.test.ts`

- [ ] **Step 1: Write failing service tests**

Test these explicit cases: normalized unique email creates CUSTOMER; duplicate email returns `EMAIL_ALREADY_EXISTS`; password mismatch is a field error; successful login creates a session; unknown email and wrong password both return `AUTH_INVALID_CREDENTIALS`.

Core assertion:

```ts
const result = await service.register({ name: "Lan", email: " LAN@EXAMPLE.COM ", password: "long-password", passwordConfirmation: "long-password" });
expect(result.user).toMatchObject({ email: "lan@example.com", role: "CUSTOMER" });
expect(result).not.toHaveProperty("passwordHash");
```

- [ ] **Step 2: Verify failure**

```bash
npm run test:integration -- tests/integration/auth/service.test.ts
```

- [ ] **Step 3: Implement schemas and services**

`registerSchema` requires trimmed name, lowercase email, password minimum 8, matching confirmation. `loginSchema` requires email/password. Repositories expose only `findByEmail`, `findPublicById`, `insertCustomer`, `insertSession`, `findValidSession`, and `deleteSession`. `AuthService` returns public user and raw token only to the route layer.

- [ ] **Step 4: Run and commit**

```bash
npm run test:integration -- tests/integration/auth/service.test.ts
npm run typecheck
git add src/lib/validation/auth.ts src/server/auth tests/integration/auth/service.test.ts
git commit -m "feat: implement authentication service

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 6: Add secure auth routes and guards

**Files:**
- Create: `src/lib/contracts/api.ts`
- Create: `src/server/auth/cookies.ts`
- Create: `src/server/auth/current-user.ts`
- Create: `src/app/api/auth/register/route.ts`
- Create: `src/app/api/auth/login/route.ts`
- Create: `src/app/api/auth/logout/route.ts`
- Create: `src/app/api/auth/session/route.ts`
- Test: `tests/integration/auth/routes.test.ts`

- [ ] **Step 1: Write failing route/guard tests**

Assert registration returns 201 and `Set-Cookie` with `HttpOnly`, `SameSite=Lax`; login failure is generic; session response omits hash/token; `requireAdmin` rejects CUSTOMER.

- [ ] **Step 2: Verify failure**

```bash
npm run test:integration -- tests/integration/auth/routes.test.ts
```

- [ ] **Step 3: Implement API result and cookie behavior**

```ts
export type ApiSuccess<T> = { success: true; data: T };
export type ApiFailure = { success: false; error: { code: string; message: string; fieldErrors?: Record<string, string[]> } };
```

Cookie name is `twinkle_session`, path `/`, `httpOnly: true`, `sameSite: "lax"`, `secure` in production, and max age matching session expiry. Implement `getCurrentUser`, `requireUser`, and `requireAdmin` with database lookup and typed unauthorized/forbidden errors.

- [ ] **Step 4: Run and commit**

```bash
npm run test:integration -- tests/integration/auth/routes.test.ts
npm run typecheck
git add src/lib/contracts src/server/auth src/app/api/auth tests/integration/auth/routes.test.ts
git commit -m "feat: expose secure authentication routes

Co-Authored-By: Claude <noreply@anthropic.com>"
```

### Task 7: Build registration, login, and account UI

**Files:**
- Create: `src/features/auth/auth-client.ts`
- Create: `src/features/auth/register-form.tsx`
- Create: `src/features/auth/login-form.tsx`
- Create: `src/features/auth/sign-out-button.tsx`
- Create: `src/app/(auth)/register/page.tsx`
- Create: `src/app/(auth)/login/page.tsx`
- Create: `src/app/account/page.tsx`
- Test: `tests/unit/auth/register-form.test.tsx`

- [ ] **Step 1: Write failing form tests**

Assert mismatch shows field error without fetch; valid submit disables button with `Đang đăng ký…`; server field errors preserve name/email; successful response redirects only to a validated internal `returnTo`.

- [ ] **Step 2: Verify failure**

```bash
npm test -- tests/unit/auth/register-form.test.tsx
```

- [ ] **Step 3: Implement forms**

Use React Hook Form plus Zod resolver. The client posts JSON to auth routes. Validate `returnTo` with `value.startsWith("/") && !value.startsWith("//")`, otherwise use `/account`. Account page is server-rendered, requires a user, displays name/email, a sign-out button, and an order-history slot for Feature 004.

- [ ] **Step 4: Run feature quality gate**

```bash
npm test -- tests/unit/auth
npm run test:integration -- tests/integration/auth
npm run lint
npm run typecheck
npm run build
```

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/features/auth 'src/app/(auth)' src/app/account tests/unit/auth
git commit -m "feat: add customer authentication experience

Co-Authored-By: Claude <noreply@anthropic.com>"
```
