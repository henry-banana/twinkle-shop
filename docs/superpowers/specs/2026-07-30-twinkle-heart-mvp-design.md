# Twinkle Heart MVP — System Design

**Status:** Approved for implementation planning  
**Date:** 2026-07-30  
**Source requirements:** `../../../../Twinkle_Heart_MVP_System_Requirements.md` (workspace input outside this repository)  
**Source prototype:** `../../../../base/trang_web_b_n_len_th_c_ng (1).tsx` (workspace input outside this repository)

## 1. Purpose

Twinkle Heart is a deployable, lightweight e-commerce MVP for a handmade crochet and knitted-product shop. It must preserve the existing soft, playful, coquette brand while replacing the prototype's hard-coded and browser-only behavior with real authentication, catalog administration, order persistence, private payment-proof storage, deterministic chatbot matching, and first-party analytics.

The implementation will be a single Next.js TypeScript repository deployed as one Vercel project. Persistent application data will use Neon PostgreSQL. Product images and payment proofs will use Google Drive through a storage abstraction. Development and tests may use local adapters until production credentials are available.

This design converts the system requirements into eight independently planned Spec Kit features and implements them in dependency waves so subagents can work safely without inventing competing foundations.

## 2. Goals and non-goals

### 2.1 Goals

1. Deliver the complete MVP scope defined in the source requirements.
2. Keep all core actions real and persistent: registration, sign-in, product administration, order creation, payment-proof upload, order management, chatbot queries, and analytics events.
3. Keep the application compatible with the selected free-tier services for demo use.
4. Preserve Twinkle Heart's visual identity while improving accessibility, responsiveness, performance, and maintainability.
5. Make local development and automated testing possible before Neon and Google Drive credentials are supplied.
6. Provide repeatable setup, migration, seed, test, and deployment instructions.
7. Make each feature independently understandable, testable, and suitable for constrained subagent ownership.

### 2.2 Non-goals

The MVP excludes payment gateways, automated bank verification, email delivery, email verification, password recovery, social login, product reviews, vouchers, loyalty systems, carrier APIs, advanced inventory forecasting, vector databases, generative AI, external analytics platforms, native applications, microservices, and complex role-based access control.

Custom-product discussions remain on Instagram. The web application tracks the contact click but does not implement a custom-order workflow.

## 3. Approved decisions

| Area | Decision |
|---|---|
| Delivery scope | Implement the complete MVP in the first program of work |
| Specification structure | Eight independent Spec Kit feature specifications |
| Implementation strategy | Dependency waves with constrained subagent file ownership |
| Application | Next.js App Router with TypeScript |
| Hosting | One Vercel project |
| Production database | Neon PostgreSQL through Drizzle ORM |
| Local/test database | PGlite using PostgreSQL-compatible schema and repositories |
| Production storage | Google Drive through `StorageService` |
| Local/test storage | Gitignored local adapter and in-memory test fake |
| Authentication | Credentials, password hashing, opaque database sessions, secure cookie |
| Customer accounts | Registration activates and signs in the customer immediately; no email verification |
| Cart | Versioned browser localStorage; no cross-device synchronization |
| Chatbot | Deterministic PostgreSQL trigram and keyword matching; approved answers only |
| Analytics | First-party event table and SQL summaries; no external service or chart library |
| UI direction | Preserve coquette identity while simplifying heavy effects and improving accessibility |
| Test scope | Unit tests, integration tests, and core Playwright end-to-end flows |
| Credentials | Production adapters plus local/test fallbacks until credentials are supplied |
| Production fallback policy | No local fallback in production; missing required credentials fail fast |

## 4. Architecture

### 4.1 Runtime view

```text
Browser
  |
  v
Next.js App Router on Vercel
  |-- Storefront and customer account
  |-- Admin dashboard
  |-- Route Handlers and Server Actions
  `-- Server-only domain services
        |-- Authentication and sessions
        |-- Products and catalog
        |-- Orders and checkout
        |-- Storage
        |-- Chatbot
        |-- Analytics
        `-- Settings
              |-- Neon PostgreSQL via Drizzle
              `-- Google Drive via StorageService
```

All backend behavior lives in Next.js server-side code. The design does not introduce a separate API server or microservice.

### 4.2 Dependency rule

```text
app and components
  -> feature-facing controllers and contracts
  -> server domain services
  -> repository and storage interfaces
  -> Neon, Google Drive, PGlite, local, or fake adapters
```

Pages and React components must not access Drizzle or Google Drive directly. Domain services own authorization, validation, transactions, and business rules. Provider-specific behavior stays behind interfaces.

### 4.3 Proposed source structure

```text
src/
  app/
    (storefront)/
    account/
    admin/
    api/
  components/
    storefront/
    checkout/
    chatbot/
    admin/
    ui/
  features/
    auth/
    cart/
    checkout/
    chatbot/
  server/
    auth/
    products/
    orders/
    storage/
    chatbot/
    analytics/
    settings/
  db/
    schema/
    migrations/
    seed/
  lib/
    contracts/
    validation/
    formatting/
    constants/
tests/
  integration/
  e2e/
```

Exact filenames may change during planning, but module boundaries and dependency direction must remain intact.

## 5. Feature decomposition

Every feature specification must retain the applicable functional requirement IDs and acceptance criteria from the source requirements.

### 5.1 Feature 1 — Foundation and authentication

Responsibilities:

- Initialize Next.js, TypeScript, Tailwind, linting, formatting, and testing conventions.
- Establish Drizzle schema organization, migration workflow, PGlite integration setup, and database access boundaries.
- Implement users, sessions, roles, and site-settings foundations.
- Implement registration, sign-in, sign-out, session lookup, and return-to flow.
- Enforce customer and admin authorization on the server.
- Establish shared API success/error contracts and form conventions.
- Establish shared accessible UI primitives.
- Create environment and setup documentation.

This feature is the only owner of the initial shared foundation. Other feature agents consume its contracts rather than creating alternatives.

### 5.2 Feature 2 — Product catalog and admin product management

Responsibilities:

- Product categories, products, variants, image relations, and availability.
- Active storefront queries, category and bestseller filters, product detail, image fallback, and quantity constraints.
- Admin product list, creation, editing, deactivation, safe deletion, variants, bestseller state, and maximum quantity.
- Seed the six prototype products with corrected categories.
- Use the storage interface for images without owning the Google Drive adapter.

### 5.3 Feature 3 — Cart and checkout

Responsibilities:

- Versioned localStorage cart.
- Product-plus-variant item identity and quantity merging.
- Quantity changes, removal, subtotal display, and cart recovery.
- Preservation through refresh, registration, sign-in, and return to checkout.
- Checkout customer, delivery, and payment forms.
- Conditional address and transfer-proof UI.
- Invalid-cart recovery and client idempotency key creation.
- Order summary that treats displayed prices as informational.

This feature owns checkout presentation and client state, not order persistence.

### 5.4 Feature 4 — Order persistence and order management

Responsibilities:

- Orders, order items, order status history, and idempotency persistence.
- Server-side product and settings lookup, availability checks, price calculation, and totals.
- Transactional and idempotent order creation.
- Customer order history and ownership-protected details.
- Admin order list, search, filters, detail, status transition, internal note, and payment-proof review.
- Success page based on a persisted server result.

### 5.5 Feature 5 — Google Drive image storage

Responsibilities:

- Define and implement `StorageService`.
- Google OAuth refresh-token authentication.
- Separate public product and private payment-proof folders.
- Public product image permissions.
- Server-authorized private proof streaming.
- MIME, size, and empty-file validation.
- Image metadata persistence and cleanup behavior.
- Local development adapter and in-memory test fake.
- Google Drive credential setup instructions.

This feature does not own product or order business rules.

### 5.6 Feature 6 — Chatbot knowledge and matching

Responsibilities:

- Chatbot knowledge and query persistence.
- Vietnamese normalization with accented and unaccented forms.
- PostgreSQL `pg_trgm` candidate retrieval and deterministic scoring.
- Threshold, approved answer, fallback, timeout, and retry behavior.
- Browser-session conversation UI.
- Admin list, search, filters, create, edit, activate/deactivate, delete, and matcher test.
- Two-step CSV/JSON import with row-level errors.
- Frequent fallback input for analytics.

No LLM, Gemini, generated response, or client-side knowledge dump is permitted.

### 5.7 Feature 7 — First-party analytics

Responsibilities:

- Analytics event persistence and event-name allowlist.
- Safe metadata filtering and non-blocking event writes.
- Product views, cart actions, checkout, authentication, order, chatbot, and Instagram events.
- Bounded SQL summaries and frequently unanswered questions.
- Admin cards, lists, and tables without external analytics or chart dependencies.

Analytics failure must not fail product display, navigation, chatbot recovery, or order creation.

### 5.8 Feature 8 — Async UX states and error recovery

Responsibilities:

- Route skeletons and error boundaries.
- Empty, error, submitting, disabled, success, and retry states.
- Upload state machine and honest processing status.
- Chatbot thinking, fallback, timeout, error, and retry states.
- Toast versus inline critical feedback conventions.
- Keyboard access, visible focus, status announcements, contrast, reduced motion, and mobile responsiveness.
- Cross-feature E2E verification, security hardening, production build, and deployment documentation.

This integration feature improves and verifies existing domain behavior; it must not duplicate domain services.

## 6. Dependency waves and subagent ownership

### 6.1 Waves

```text
Wave 1: Feature 1 foundation and authentication
    |
    v
Wave 2: Feature 2 catalog/admin products
        + Feature 3 cart foundation where contracts are stable
    |
    v
Wave 3: Feature 5 storage
        + Feature 4 orders and checkout integration
    |
    v
Wave 4: Feature 6 chatbot
        + Feature 7 analytics
    |
    v
Wave 5: Feature 8 integration and full verification
```

Feature work may run in parallel only when dependencies and file ownership are explicit.

### 6.2 Ownership rules

1. Each implementation subagent receives a small task and an explicit set of owned files or module paths.
2. Two agents must not concurrently edit shared schemas, migrations, contracts, lockfiles, or common UI foundations.
3. An integration owner changes shared contracts before dependent tasks begin.
4. Feature agents do not expand scope or replace approved technology choices.
5. Each wave ends with integration, migration validation, type checking, tests, and independent review.
6. A verifier checks acceptance criteria using the code and observed test results rather than trusting the implementing agent's summary.

## 7. Data model

### 7.1 Domain groups

```text
Identity
  users
  sessions

Catalog
  product_categories
  products
  product_variants
  image_assets
  product_images

Commerce
  orders
  order_items
  order_status_history
  order_idempotency_keys

Chatbot
  chatbot_knowledge
  chatbot_queries

Operations
  site_settings
  analytics_events
```

The exact Drizzle symbols may vary. Relationships, constraints, ownership, and snapshot behavior defined by the source requirements are mandatory.

### 7.2 Shared data rules

- User roles are `CUSTOMER` and `ADMIN`; public registration always creates `CUSTOMER`.
- Money is stored as integer VND, never floating point.
- Timestamps are stored in UTC and displayed in Vietnamese local time.
- Email is normalized to lowercase and uniquely constrained.
- Order items retain product, variant, and unit-price snapshots.
- Product records referenced by orders are deactivated rather than physically deleted.
- Payment proofs linked to orders cannot be deleted through normal admin actions.
- Enum and error-code definitions are centralized and shared across server contracts and UI interpretation.
- Production schema changes use generated Drizzle migrations; production must not rely on direct schema push.

## 8. Authentication and authorization

### 8.1 Registration flow

```text
Registration form
  -> client validation
  -> server Zod validation
  -> normalized email uniqueness check
  -> password hash
  -> CUSTOMER user creation
  -> opaque session creation
  -> secure cookie
  -> validated return to checkout or account
```

A successful registration signs the customer in immediately. No verification message or email step is shown.

### 8.2 Session design

- The browser receives an opaque token only in an `HttpOnly` cookie.
- The database stores a hash of the session token, not the raw token.
- Production cookies use `Secure` and `SameSite=Lax` with an appropriate expiry.
- Sign-out invalidates the server session and clears the cookie.
- Password hashes and session secrets never appear in client JSON.
- `returnTo` accepts only safe internal paths to prevent open redirects.

### 8.3 Authorization

- Every admin operation calls a server-side `ADMIN` guard.
- Every customer order detail/list query is scoped by the authenticated user's ID in the database query.
- UI visibility is not treated as authorization.
- Image streaming verifies the admin role before accessing a private Drive file.

## 9. Catalog and cart flow

Storefront queries return only active categories, active products, active variants, public image metadata, and required public settings. The homepage bestseller section explicitly filters bestseller products rather than slicing the first rows.

The cart uses a versioned localStorage envelope. Its canonical item identity is `productId + variantId`, with `variantId` nullable. The UI may cache display data, but the server never trusts browser-submitted price, shipping fee, subtotal, or total.

On cart-schema upgrades, a migration should preserve valid items. Invalid individual items are removed or flagged without crashing or discarding the entire cart.

At checkout the server identifies inactive products or variants, blocks order creation, names the affected item, and leaves all other cart entries intact.

## 10. Image storage flow

### 10.1 Storage interface

The provider is hidden behind an interface conceptually equivalent to:

```ts
interface StorageService {
  uploadPublicImage(input: FileInput): Promise<StoredFile>;
  uploadPrivateImage(input: FileInput): Promise<StoredFile>;
  deleteFile(fileId: string): Promise<void>;
  getPrivateFile(fileId: string, actor: AuthenticatedUser): Promise<FileResult>;
}
```

Provider-specific identifiers may be persisted, but product, checkout, and admin services depend on the interface.

### 10.2 Product image flow

```text
Admin selects a file
  -> validate type and size
  -> verify ADMIN on server
  -> upload to public Drive folder
  -> grant read-only public permission
  -> persist ImageAsset metadata
  -> link ProductImage to product or variant
```

If Drive upload succeeds and database persistence fails, the server attempts compensating deletion. Cleanup failure is logged in sanitized form without presenting a false success.

### 10.3 Payment-proof flow

```text
Customer selects a file
  -> validate in browser
  -> authenticate upload request
  -> validate again on server
  -> upload to private Drive folder
  -> persist temporary ImageAsset
  -> return internal asset ID
  -> link the asset during order creation
```

The browser never receives a permanent public Drive URL for a payment proof. Admin access uses a protected server endpoint that streams or returns an authorized short-lived representation.

Temporary unlinked proofs are removable and eligible for cleanup. Linked proofs are retained with their orders.

## 11. Order creation and management

### 11.1 Creation flow

```text
Checkout submit
  -> verify authenticated customer
  -> validate request
  -> claim idempotency key
  -> load current products, variants, and settings
  -> reject inactive or invalid items
  -> recalculate prices, subtotal, shipping, and total
  -> verify proof ownership and requirement
  -> database transaction
       create order
       create order-item snapshots
       link payment proof
       create initial status-history row
  -> commit
  -> attempt non-blocking analytics write
  -> return order code and server-calculated summary
  -> clear browser cart
```

The cart is cleared only after the server confirms a successful transaction.

### 11.2 Idempotency

An idempotency record is scoped to the authenticated customer and operation. Repeating a completed key returns the existing successful result. A request already in progress returns a conflict/retry response. A failed attempt follows an explicit retry policy and never creates an unreported duplicate order.

The submit button is disabled during processing, but server-side idempotency remains mandatory.

### 11.3 Order status transitions

```text
PENDING_CONFIRMATION -> CONFIRMED | CANCELLED
CONFIRMED            -> PREPARING | CANCELLED
PREPARING            -> SHIPPING | CANCELLED
SHIPPING             -> COMPLETED
COMPLETED             -> terminal
CANCELLED             -> terminal
```

Every successful status change updates the order and inserts a status-history record in one transaction.

### 11.4 Payment-proof status

```text
NOT_REQUIRED
UPLOADED -> ACCEPTED | REJECTED
REJECTED -> UPLOADED
```

Payment-proof status remains separate from order status. Re-upload after rejection may use a dedicated endpoint and does not silently advance the order.

## 12. Chatbot design

### 12.1 Query flow

```text
Question
  -> lightweight rate limit
  -> normalize whitespace, case, and punctuation
  -> derive accented and unaccented forms
  -> retrieve PostgreSQL trigram candidates
  -> score canonical question, alternatives, keywords, exact phrases, and priority
  -> choose best entry
  -> apply configured threshold
  -> return stored approved answer or fixed fallback
  -> persist ChatbotQuery
  -> attempt analytics event
```

The original question is retained for display and permitted analytics. The complete knowledge dataset never ships to the browser.

### 12.2 Matching behavior

The matcher returns a result type, score, and matched knowledge ID when applicable. A score below the configured threshold always returns the configured fallback. The system never combines entries or invents new claims.

### 12.3 Import behavior

Import is a two-step operation:

1. Parse and validate the entire CSV or JSON file, reporting valid rows, invalid rows, and row-level errors.
2. After admin confirmation, import within a transaction according to the duplicate policy.

The default duplicate policy is upsert by `intent_key`, with created, updated, and rejected counts reported explicitly.

## 13. Analytics design

The application writes allowlisted events to `analytics_events`. Metadata is schema-constrained and must exclude credentials, passwords, hashes, full proof content, and unnecessary personal data.

Core operations treat analytics as best effort:

```text
core operation succeeds
  -> attempt event write
  -> on analytics failure, log a sanitized warning
  -> preserve core success
```

Admin summaries use bounded SQL aggregate queries. The server does not send the full event dataset to the browser for aggregation.

Required outputs include product views, cart additions, checkout starts, order count, most-viewed and most-added products, chatbot matches, chatbot fallbacks, and frequent fallback questions.

## 14. UI and interaction design

### 14.1 Brand direction

Retain:

- Pastel pink/coquette palette.
- Twinkle Heart wordmark and playful typography.
- Soft cards, rounded controls, bows and handmade visual cues.
- Friendly Vietnamese copy and restrained delightful motion.

Simplify or remove:

- Persistent canvas particle work that consumes resources.
- Global transitions applied to every element.
- Excessive random theme changes and decorative motion that distract from commerce.
- Animations that ignore reduced-motion preferences.

The result should feel recognizably Twinkle Heart while prioritizing product browsing, checkout clarity, mobile performance, and accessibility.

### 14.2 Async states

Every data-dependent surface defines the applicable idle, loading, success, empty, error, submitting, and disabled states. Route loading uses layout-shaped skeletons. Critical failures appear inline with recovery actions; a toast is never the only indication of checkout failure.

### 14.3 Accessibility and responsive behavior

- Customer flows support approximately 360 px through desktop.
- Admin pages remain usable on mobile through responsive cards or controlled table scrolling.
- Controls are keyboard operable and show visible focus.
- Icon-only buttons have accessible names.
- Status is not communicated by color alone.
- Important async updates are announced where practical.
- Motion respects `prefers-reduced-motion`.
- Dynamic themes retain readable contrast.

## 15. Error handling

### 15.1 Contract

Server APIs return one of:

```ts
{ success: true, data: T }
```

or:

```ts
{
  success: false,
  error: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[]>;
  };
}
```

Representative error codes include:

- `AUTH_INVALID_CREDENTIALS`
- `EMAIL_ALREADY_EXISTS`
- `FORBIDDEN`
- `PRODUCT_NOT_FOUND`
- `CART_ITEM_UNAVAILABLE`
- `ORDER_DUPLICATE_SUBMISSION`
- `PAYMENT_PROOF_REQUIRED`
- `UPLOAD_TYPE_NOT_ALLOWED`
- `UPLOAD_TOO_LARGE`
- `CHATBOT_NO_MATCH`
- `RATE_LIMITED`

Codes are stable for client behavior. Messages are actionable Vietnamese copy. Known field errors appear next to affected fields.

### 15.2 Isolation and recovery

- Production responses do not expose stack traces, SQL details, or provider credentials.
- Upload failure preserves checkout data and selected-file information where possible.
- Order failure preserves cart and form data.
- Chatbot failure keeps the question visible, ends thinking state, enables input, and offers retry.
- Analytics failure does not change a successful core operation.
- Error boundaries isolate storefront, chatbot, and admin failures.

## 16. Environment and credentials

### 16.1 Committed setup artifacts

Implementation must create and maintain:

```text
.env.example
docs/setup/environment.md
docs/setup/database.md
docs/setup/google-drive.md
docs/setup/deployment.md
```

`.env.example` lists variable names and safe placeholders only. Real local values live in `.env.local`, which is gitignored. Vercel values are entered through project environment settings.

### 16.2 Expected variables

```dotenv
DATABASE_URL=
AUTH_SECRET=
NEXT_PUBLIC_APP_URL=http://localhost:3000

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REFRESH_TOKEN=
GOOGLE_PRODUCT_IMAGE_FOLDER_ID=
GOOGLE_PAYMENT_PROOF_FOLDER_ID=

ADMIN_SEED_EMAIL=
ADMIN_SEED_PASSWORD=

# Development and test only
DATABASE_ADAPTER=pglite
STORAGE_ADAPTER=local
LOCAL_STORAGE_PATH=.local/storage
```

The implementation plan may refine names, but it must update the example and documentation in the same task.

### 16.3 Documentation requirements

The setup documents explain:

- How to create a Neon project and obtain its pooled connection string.
- How to generate a strong `AUTH_SECRET`.
- How to create a Google Cloud project, OAuth consent configuration, OAuth credentials, and refresh token.
- How to create separate product-image and payment-proof Drive folders and obtain their IDs.
- Where to put each value in `.env.local` and Vercel.
- Which values are required in development, test, preview, and production.
- How to validate database, migration, seed, and Drive connectivity.
- How to rotate or revoke credentials.
- Why real secrets must never be committed, pasted into docs, or exposed through `NEXT_PUBLIC_` variables.

### 16.4 Adapter policy

- Local development may use PGlite and gitignored local file storage.
- Unit tests use in-memory fakes where isolation is useful.
- Integration tests use PGlite and fake storage unless explicitly exercising a provider sandbox.
- Production and Vercel preview configurations selected for external integration must use Neon and Google Drive.
- When `NODE_ENV=production` or `VERCEL=1`, missing required production credentials cause explicit validation failure. The application must not silently switch to local adapters.
- Development startup clearly identifies active adapters to prevent confusing local persistence with provider integration.

## 17. Testing strategy

### 17.1 Unit tests

- Zod validation and normalization.
- Password and session helpers.
- Cart reducer and localStorage migration.
- Money, shipping fee, and total calculation.
- Order-status transitions.
- Chatbot normalization and scoring.
- File validation.
- Analytics metadata sanitization.

### 17.2 Integration tests

- Drizzle repositories against PGlite.
- Registration and session lifecycle.
- Admin authorization and customer ownership checks.
- Product CRUD, deactivation, and safe deletion.
- Idempotent order transaction and order-item snapshots.
- Payment-proof ownership and linking.
- Status history transaction.
- Chatbot matching and two-step import.
- Analytics aggregate queries.
- Storage contract using a fake adapter.

### 17.3 Playwright core flows

1. Browse, add to cart, register, and return to checkout.
2. Submit COD checkout, create exactly one order, and clear the cart.
3. Submit bank-transfer checkout with a completed payment-proof upload.
4. Reject order creation and preserve cart and form state.
5. Allow a customer to view only their own orders.
6. Deny customer access to admin endpoints.
7. Let an admin manage a product and update an order status with history.
8. Exercise chatbot matched, fallback, and retryable error states.
9. Preserve cart and valid session through refresh.
10. Complete customer flows at a 360 px viewport without page overflow.

Provider adapters additionally require explicit smoke scripts or documented checks when credentials become available.

## 18. Quality gates

A dependency wave is complete only when:

1. Its Spec Kit requirements and tasks trace to source requirement IDs.
2. Schema and generated migrations are valid.
3. Formatting, lint, type checking, and relevant tests pass.
4. Feature acceptance criteria are verified.
5. Independent review finds no unresolved blocking defect.
6. Changes stay within assigned ownership or record an approved integration change.
7. Any new or renamed environment variable is documented in the same change.

The final wave additionally requires full E2E execution, accessibility smoke checks, security review, production build, repeatable migrations and seed, and deployment documentation.

## 19. Definition of done

The MVP is complete when:

- All eight feature specifications are implemented and verified.
- Visitors can browse and maintain a persistent local cart.
- Customers can register, sign in, create real orders, and view only their own orders.
- Admins can manage products, variants, images, orders, chatbot knowledge, settings, and analytics summaries.
- Product images and private payment proofs persist through Google Drive when production credentials are configured.
- Order totals are server-calculated and order creation is transactional and idempotent.
- Chatbot matching returns only approved knowledge or the configured fallback.
- Required async, empty, success, failure, and retry states are present.
- Core unit, integration, and Playwright tests pass.
- Production build succeeds without local-adapter fallback.
- Neon migrations and seed are repeatable.
- No secret is committed or exposed to browser code.
- Environment, local setup, provider setup, and Vercel deployment can be repeated from repository documentation.

## 20. Implementation planning boundary

After this design is approved in its committed form, the next step is to create a detailed implementation plan. That plan will:

1. Initialize Spec Kit in the empty repository.
2. Establish a project constitution covering architecture, testing, security, file ownership, and verification rules.
3. Generate the eight feature specifications in dependency order.
4. Create feature plans and tasks with source requirement traceability.
5. Identify exact files, commands, tests, and subagent boundaries for each dependency wave.
6. Start implementation only after the plan is accepted.

This design does not itself authorize agents to bypass feature dependencies, change the fixed stack, expose credentials, or replace deterministic chatbot matching with generative AI.
