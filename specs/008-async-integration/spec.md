# Feature Specification: Async UX and Integration Verification

**Feature Branch**: `008-async-integration`

**Created**: 2026-07-30

**Status**: Draft

**Input**: Cross-feature route/component states, upload and chatbot recovery, accessibility, responsive behavior, abuse protection, end-to-end quality, security, setup, and deployment verification.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Understand Every Data and Submission State (Priority: P1)

A customer or admin always sees an appropriate idle, loading, success, empty, error, submitting, or disabled state for a data-dependent surface, with layout-shaped loading, actionable recovery, and no unexplained blank area or premature success.

**Why this priority**: A real MVP is usable only when users can understand asynchronous work and recover from failure.

**Independent Test**: Force each standard state on product grids/detail, customer/admin lists, analytics cards, and representative forms, verifying state-specific content, timing, retry, and server-confirmed success.

**Acceptance Scenarios**:

1. **Given** a data-dependent route remains pending for 300 ms, **When** that threshold is reached, **Then** a layout-shaped skeleton or honest loading state appears instead of blank content.
2. **Given** a request succeeds with no records, **When** rendering completes, **Then** a meaningful empty state appears distinct from error.
3. **Given** a request fails, **When** the error state appears, **Then** a specific message and applicable retry action are available without breaking unrelated surfaces.
4. **Given** create, update, login, register, checkout, or upload begins valid submission, **When** it is pending, **Then** the initiating action disables immediately, prevents duplicate submission, preserves layout, and describes the action in progress.
5. **Given** a known validation error, **When** submission fails, **Then** field feedback appears near the field, focus moves to the first invalid field, and valid entered data remains.

---

### User Story 2 - Complete or Recover an Image Upload Honestly (Priority: P1)

A customer uploading proof and an admin uploading product imagery progress through explicit empty, validating, uploading, server-processing, success, failure, and removing states, without fake progress or collateral form loss.

**Why this priority**: Upload spans browser, provider, and metadata work and must not mislead customers at checkout.

**Independent Test**: Drive every upload state with valid/invalid files, delayed server storage, success, failure, retry, replace/remove, and failed removal while checking the rest of the form.

**Acceptance Scenarios**:

1. **Given** no file is selected, **When** upload UI appears, **Then** allowed formats, configured maximum size, and clear selection action are shown.
2. **Given** a file is selected, **When** validation runs, **Then** filename and possible preview appear and invalid type, empty file, or size over the configured default 4 MB is rejected with a specific reason before upload.
3. **Given** browser transfer is active, **When** proof is required, **Then** order submission remains disabled, preview remains where possible, and progress is honest rather than a fabricated percentage.
4. **Given** browser transfer ended but provider/metadata persistence continues, **When** processing is active, **Then** `Đang lưu ảnh…` or equivalent is shown and success is withheld.
5. **Given** upload succeeds, **When** a valid stored asset is returned, **Then** preview, filename, success indicator, and replace/remove controls appear.
6. **Given** upload or removal fails, **When** recovery appears, **Then** retry/replace is available, checkout data remains, and failed removal restores the prior visible image.

---

### User Story 3 - Recover Checkout and Chatbot Without Losing Context (Priority: P1)

Checkout and chatbot preserve the user's work during slow, failed, or timed-out operations, distinguish fallback from technical error, and make retry safe.

**Why this priority**: These are the most failure-sensitive customer journeys and require integrated behavior across feature boundaries.

**Independent Test**: Simulate slow and failed order creation, proof upload, chatbot matching, analytics, and timeouts, verifying state preservation, duplicate protection, isolation, and retry.

**Acceptance Scenarios**:

1. **Given** checkout submission fails, **When** the error returns, **Then** cart and valid form values remain, critical error appears inline rather than toast-only, action re-enables, and no success page appears.
2. **Given** order creation succeeds, **When** authoritative confirmation arrives, **Then** success is shown and cart clearing occurs only at that point.
3. **Given** a chatbot question is accepted, **When** matching is pending, **Then** the message appears immediately, duplicate send disables, a screen-reader-named typing indicator is shown, and newest content remains visible unless the user intentionally scrolled upward.
4. **Given** the chatbot returns below-threshold fallback, **When** displayed, **Then** configured fallback/contact appears and is not styled or announced as a confident match.
5. **Given** chatbot matching fails or times out, **When** pending ends, **Then** the question remains, a retryable service error replaces thinking, input re-enables, and an unrelated fallback is not shown.
6. **Given** chatbot or analytics fails, **When** storefront/core order behavior continues, **Then** the unrelated failure is isolated.

---

### User Story 4 - Use the MVP with Keyboard, Assistive Technology, and Any Supported Width (Priority: P1)

Customer flows from approximately 360 px through desktop and admin flows across mobile/tablet/desktop remain operable without page overflow, with semantic controls, visible focus, status announcements, readable contrast, and reduced motion.

**Why this priority**: Accessibility and mobile usability are mandatory quality attributes, not optional polish.

**Independent Test**: Complete core flows at 360, 768, and 1280 px using keyboard only and WCAG 2.2 AA accessibility inspection, including dynamic states and reduced-motion preference.

**Acceptance Scenarios**:

1. **Given** keyboard-only input, **When** a user traverses a core flow, **Then** all actions are reachable in logical order and visible focus is always apparent.
2. **Given** icon-only controls or form fields, **When** inspected by assistive technology, **Then** each has an accessible name and semantic label.
3. **Given** an important async status changes, **When** loading/submitting/uploading/error/success occurs, **Then** the change is announced where practical and not communicated by color alone.
4. **Given** reduced motion is requested, **When** decorative or state animations would run, **Then** nonessential motion is reduced or disabled.
5. **Given** a 360 px customer viewport or mobile admin viewport, **When** core pages are used, **Then** there is no uncontrolled horizontal page overflow; wide admin data uses responsive presentation or controlled scrolling.

---

### User Story 5 - Resist Basic Abuse and Enforce Security Boundaries (Priority: P1)

The integrated application limits repeated failed login, account creation, chatbot, and order-creation attempts; validates and authorizes trusted operations; and reveals no secret, sensitive log data, cross-customer order, or private proof.

**Why this priority**: Security controls must be verified across actual routes and flows rather than assumed from individual feature rules.

**Independent Test**: Exercise rate thresholds, direct protected requests, identifier tampering, malicious input/upload metadata, response/log inspection, and production configuration checks.

**Acceptance Scenarios**:

1. **Given** repeated failed login, excessive registration, chatbot, or order attempts, **When** the configured lightweight limit is exceeded, **Then** further attempts receive a stable limited response and recover after the documented window/policy.
2. **Given** a customer directly calls an admin action or another customer's order/proof identifier, **When** evaluated server-side, **Then** access is denied and protected content is absent.
3. **Given** invalid domain input or upload metadata bypasses the browser, **When** submitted directly, **Then** server validation rejects it.
4. **Given** responses, browser assets, and logs are scanned, **When** representative success and failure flows finish, **Then** no password, hash, full token, provider credential, raw proof content, stack trace, or secret public configuration is found.

---

### User Story 6 - Verify, Set Up, and Deploy the Complete MVP (Priority: P2)

A developer or operator can repeat local setup, migrations, demo initialization, provider readiness checks, production build, and one-project deployment using documented non-secret configuration, while automated tests verify core journeys.

**Why this priority**: The MVP is only complete when its real integrated behavior is repeatable and deployable.

**Independent Test**: Start from documented prerequisites in a clean environment, run migrations/seed and automated quality gates, build production, validate external configuration failure/success, deploy, and execute smoke journeys.

**Acceptance Scenarios**:

1. **Given** a clean local environment, **When** documented setup, migrations, and demo initialization are followed, **Then** the application starts with the declared development adapters and sample data without real secrets committed.
2. **Given** production configuration is incomplete, **When** readiness/build/start is evaluated, **Then** it fails explicitly and never silently uses local database or storage adapters.
3. **Given** complete production configuration, **When** build and deployment checks run, **Then** one deployable application is produced and core smoke journeys reach the configured persistent services.
4. **Given** the full automated suite, **When** quality gates run, **Then** unit, integration, authorization, and core end-to-end scenarios pass, including browse/cart/auth return, COD order, transfer proof, failure preservation, ownership, admin product/order operations, chatbot matched/fallback/error, refresh, and 360 px flow.

### Edge Cases

- A loading operation completes before the visual delay; content appears without distracting skeleton flicker.
- A route or component errors while chatbot or navigation remains usable; error boundaries isolate the surface.
- A retry is activated repeatedly or while the original request still resolves; client disabling and domain idempotency prevent duplicates.
- A toast disappears before a user understands a critical failure; checkout/form/upload errors always remain inline until resolved.
- User intentionally scrolls upward in chat; new responses do not forcibly steal scroll position, while new-content affordance remains discoverable.
- Dynamic theme or image fallback changes contrast; text and focus remain readable.
- A table has long unbroken values; mobile presentation contains it without whole-page overflow.
- In-memory/IP-based abuse controls reset or distribute in a serverless environment; limitations are documented and security tests verify the declared behavior rather than promising global precision.
- External provider credentials are unavailable during local tests; local/fake adapters are explicit and production checks still fail closed.
- Seed, migration, or deployment is repeated; procedures are idempotent or clearly report safe pre-existing state.

## Requirements *(mandatory)*

### Functional Requirements

- **UX-7.1 Standard UI states**: Every data-dependent component MUST define applicable `idle`, `loading`, `success`, `empty`, `error`, `submitting`, and `disabled` states; disabled reasons MUST be clear when not obvious, and pending content MUST NOT be an unexplained blank area.
- **UX-7.2 Loading timing**: Operations completing before 300 ms MAY avoid full loading feedback; an operation still pending at 300 ms MUST show loading. Route loading SHOULD use skeletons, with blocking full-screen state only when interaction must stop.
- **UX-7.3 Skeletons**: Product grids/detail, customer order list, admin order/product lists, and analytics cards MUST use layout-approximating skeletons that avoid dramatic content shift.
- **UX-7.4 Submission states**: Create, update, login, register, checkout, and upload actions MUST disable immediately after valid submission begins, use spinner plus clear action text, preserve control width, prevent multiples, and restore after error.
- **UX-7.5 Form behavior**: Forms MUST perform obvious client validation and repeat critical validation server-side, show field errors nearby, focus the first invalid field, preserve valid data after server/network errors, and use specific known-cause messages.
- **UX-7.6 Toast and inline feedback**: Toasts MAY communicate short nonblocking outcomes; action-required form/upload/checkout errors MUST be inline, and toast MUST NOT be the only critical checkout failure signal.
- **UX-7.7 Image loading**: Product images MUST reserve space, show placeholder/skeleton, may fade in when ready, show fallback on failure, and MUST NOT endlessly retry a broken image without user control.
- **UX-7.8 Image upload states**: Upload MUST implement empty, selected/validating, uploading, provider/server-processing, success, failure, and removal states with allowed formats, configured default 4 MB maximum, preview/filename where possible, specific validation, honest progress, required-proof submission lock, retry/replace/remove, and prior-state restoration after failed removal. Completion MUST wait for valid provider ID and metadata.
- **UX-7.9 Checkout UX**: Checkout MUST keep an order summary visible; update shipping and final totals on delivery change; conditionally reveal address and bank/proof fields; disable submit while required proof is incomplete; show success only after authoritative order creation; and preserve cart/form on failure.
- **UX-7.10 Chatbot thinking UX**: Chat MUST add accepted customer text immediately, clear input only after acceptance, prevent duplicate send during matching, expose a screen-reader-named genuine thinking indicator, manage newest-content scroll respectfully, and replace thinking with approved answer, honest fallback, retryable error, or timeout recovery as appropriate.
- **UX-7.11 Admin table UX**: Admin lists MUST provide initial skeleton rows, empty state, practical filter preservation, disabled saving actions, destructive confirmation, and pagination for potentially large results.
- **UX-7.12 Confirmation policy**: Local cart/preferences MAY update optimistically. Registration, login, order creation, product changes, order-status changes, knowledge import, and image upload MUST NOT show success before server confirmation.
- **UX-7.13 Accessibility**: The interface MUST be keyboard usable with visible focus, semantic labels, accessible names for icon-only controls, practical async announcements, non-color-only status, reduced nonessential motion, and readable contrast across dynamic themes.
- **UX-7.14 Responsive design**: Customer flows MUST work from approximately 360 px through tablet/desktop. Admin pages MUST remain usable on mobile without uncontrolled horizontal page overflow, using responsive cards or controlled table scrolling where needed.
- **NFR-001 Mobile-first customer experience**: Storefront browsing and checkout MUST prioritize mobile usability and performance.
- **NFR-002 Initial data loading**: Initial page/product data MUST load efficiently and public pages MUST NOT download all admin or chatbot data. Common seeded-demo product and customer data requests MUST achieve p95 response time at or below 2 seconds under 10 concurrent requests.
- **NFR-003 Chatbot dataset size**: With 5,000 active entries and 10 concurrent requests, chatbot matching MUST achieve p95 at or below 1 second, use the Feature 001 timeout setting (default 3000 ms), match on trusted server/database behavior, and never ship the complete knowledge base to the browser. Feature 006 owns scoring and timeout outcomes.
- **NFR-004 Database pagination**: Product/customer-facing lists MUST default to 24 items per page. Admin product, order, chatbot, and analytics lists MUST default to 20 and accept no page size above 100; domain features own query semantics and this feature verifies integration.
- **NFR-005 Failure isolation**: Chatbot failure MUST NOT break storefront behavior; analytics-write failure MUST NOT block order creation or core navigation.
- **NFR-006 Data consistency**: Integrated verification MUST prove order and order-item creation commit transactionally. Feature 004 owns transaction behavior.
- **NFR-007 Browser refresh**: Refresh MUST retain a still-valid session, local cart, and persisted orders/admin data.
- **NFR-008 Time handling**: Persistent timestamps MUST be UTC and user-visible times MUST use Vietnamese local time.
- **UX-X-001 Abuse protection**: Defaults are failed login 5 attempts per 15 minutes keyed by hashed IP plus normalized account identity; registration 5 per hour per hashed IP; chatbot 30 per minute per session plus hashed IP; and order creation 5 per 10 minutes per authenticated user. Limited responses MUST be predictable. Serverless distribution/reset limitations and the fact that these are lightweight MVP controls MUST be documented.
- **UX-X-002 End-to-end coverage**: Automated end-to-end verification MUST cover browse/add/register/return, COD success and exact-one order, bank transfer with completed proof, failed-order state preservation, order ownership, admin denial, admin product/order operation with status history, chatbot matched/fallback/error, refresh persistence, and customer flows at 360, 768, and 1280 px.
- **UX-X-003 Security verification**: Integrated checks MUST exercise server authorization, ownership, server validation, upload safety, safe error responses, secret/public configuration separation, and sensitive-log exclusions.
- **UX-X-004 Setup and deployment verification**: Setup MUST define required configuration, migrations, repeatable seed, database/storage readiness, production build, and one-project deployment. Production/externally integrated environments MUST fail closed rather than silently select local adapters.
- **UX-X-005 Domain ownership**: This feature MUST consume the contracts and observable behaviors owned by Features 001–007 and MUST NOT create alternate authentication, catalog, cart, order, storage, chatbot, or analytics domain rules.
- **UX-X-006 Import and reporting bounds**: Chatbot CSV/JSON import MUST accept no file over 5 MB and no more than 5,000 rows. Analytics summaries MUST default to the latest 30 days, allow no range above 366 days, and limit each top-ranked list to 20 entries. The image-upload default remains 4 MB and is unrelated to the chatbot import limit.
- **UX-X-007 Accessibility release gate**: Targeted customer/admin flows at 360, 768, and 1280 px MUST satisfy WCAG 2.2 AA, report zero automated serious or critical violations, and pass keyboard/manual gates. A critical barrier is any issue that prevents a user from completing a core action or perceiving/operating required content without a mouse or with assistive technology; any critical barrier blocks release.

### Key Entities *(include if feature involves data)*

- **Async View State**: The observable state and recovery actions of a data or submission surface; it does not own domain data.
- **Upload View State**: Presentation of selection, validation, transfer, provider processing, success, failure, and removal around Feature 005's storage result.
- **Integration Scenario**: A cross-feature user journey with actors, prerequisites, expected domain outcomes, UI states, accessibility/responsive checks, and failure recovery.
- **Readiness Result**: A non-secret outcome that identifies whether the selected environment has valid configuration, migrations, seed/provider connectivity, and deployable build prerequisites.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every enumerated data surface demonstrates all applicable standard states; a surface still pending at 300 ms shows feedback, no pending state renders an unexplained blank area, and every recoverable error exposes an action.
- **SC-002**: Common seeded-demo product/customer requests achieve p95 at or below 2 seconds under 10 concurrent requests; product/customer pages return at most 24 items by default and admin pages default to 20 with a hard maximum of 100.
- **SC-003**: Upload integration passes every state from empty through removal, rejects images over the 4 MB default, and preserves checkout data for every upload/removal failure case.
- **SC-004**: Chatbot with 5,000 active entries at 10 concurrent requests achieves p95 at or below 1 second; timeout by the default 3000 ms stops thinking, preserves context, restores controls, and never appears as fallback.
- **SC-005**: Core journeys at 360, 768, and 1280 px satisfy WCAG 2.2 AA with zero automated serious/critical violations, pass keyboard/manual gates, and contain zero critical barriers or uncontrolled horizontal overflow.
- **SC-006**: Direct cross-role and cross-owner access is denied, malicious server input is rejected, and representative responses/browser content/logs expose zero secrets, sensitive values, raw proof content, or stack traces.
- **SC-007**: Each abuse-protected action limits exactly at its stated default policy and becomes available again after the stated window, subject to documented serverless limitations.
- **SC-008**: Chatbot imports over 5 MB or 5,000 rows are rejected; analytics defaults to 30 days, rejects ranges over 366 days, and returns at most 20 entries per top list.
- **SC-009**: Before release, every required core journey produces its specified observable result, including exact-one order creation, failure isolation, ownership protection, admin processing, chatbot outcomes, refresh persistence, and all three reference viewports.
- **SC-010**: A new operator following maintained setup information can reach a usable sample storefront and repeat preparation safely; incomplete production configuration fails closed, while complete configuration yields one deployable application whose core journeys use configured persistent services.

## Assumptions and Dependencies

- Features 001–007 are the sole owners of domain entities, validation rules, persistence, and authoritative outcomes. This feature integrates their public contracts and reports defects rather than reimplementing them.
- The externally mandated application is a single Next.js TypeScript repository deployed as one Vercel project, with Neon PostgreSQL production persistence and Google Drive production image storage. Local/test adapters are allowed only when explicitly selected outside production.
- Automated verification includes unit, PostgreSQL-compatible integration, and browser end-to-end coverage. Provider credentials may be verified with explicit smoke procedures when available.
- Accessibility smoke checks complement but do not replace keyboard and responsive journey observation.
- A lightweight serverless-compatible abuse mechanism is sufficient for MVP if its scope and reset/distribution limitations are explicitly documented.
- Visual identity remains soft, playful, coquette, handmade, and youthful, while nonessential heavy motion is reduced and respects user preferences.

## Traceability

| Normative ID | Source clause or design extension | Story / measurable verification |
|---|---|---|
| `UX-7.1` | Source UX section 7 | Story 1 scenarios 1–5; SC-001 |
| `UX-7.2` | Source UX section 7 | Story 1 scenario 1 and fast-loading edge case; SC-001 |
| `UX-7.3` | Source UX section 7 | Story 1 scenarios 1–2; SC-001 |
| `UX-7.4` | Source UX section 7 | Story 1 scenario 4; SC-001 |
| `UX-7.5` | Source UX section 7 | Story 1 scenario 5; SC-001 |
| `UX-7.6` | Source UX section 7 | Story 1 scenario 3 and Story 3 scenario 1; SC-001 |
| `UX-7.7` | Source UX section 7 | Story 2 scenarios 1–2; SC-003 |
| `UX-7.8` | Source UX section 7 | Story 2 scenarios 1–6; SC-003 |
| `UX-7.9` | Source UX section 7 | Story 3 scenarios 1–2; SC-009 |
| `UX-7.10` | Source UX section 7 | Story 3 scenarios 3–5; SC-004 |
| `UX-7.11` | Source UX section 7 | Story 1 scenarios 1–4; SC-001–SC-002 |
| `UX-7.12` | Source UX section 7 | Story 1 scenario 4 and Story 3 scenario 2; SC-001, SC-009 |
| `UX-7.13` | Source UX section 7 | Story 4 scenarios 1–4; SC-005 |
| `UX-7.14` | Source UX section 7 | Story 4 scenario 5; SC-005 |
| `NFR-001` | Source performance/reliability section 11 | Story 4 independent test and scenario 5; SC-005 |
| `NFR-002` | Source performance/reliability section 11 | Story 1 scenario 1; SC-002 |
| `NFR-003` | Source performance/reliability section 11 | Story 3 scenarios 3–5; SC-004 |
| `NFR-004` | Source performance/reliability section 11 | Story 1 scenarios 1–2; SC-002 |
| `NFR-005` | Source performance/reliability section 11 | Story 3 scenario 6; SC-004 |
| `NFR-006` | Source performance/reliability section 11 | Story 6 scenario 4; SC-009 |
| `NFR-007` | Source performance/reliability section 11 | Story 6 scenario 4 and refresh edge coverage; SC-009 |
| `NFR-008` | Source performance/reliability section 11 | Story 6 scenario 4; SC-009 |
| `UX-X-001` | Approved design or deterministic extension described by this requirement | Story 5 scenario 1; SC-007 |
| `UX-X-002` | Approved design or deterministic extension described by this requirement | Story 6 scenario 4; SC-009 |
| `UX-X-003` | Approved design or deterministic extension described by this requirement | Story 5 scenarios 2–4; SC-006 |
| `UX-X-004` | Approved design or deterministic extension described by this requirement | Story 6 scenarios 1–3; SC-010 |
| `UX-X-005` | Approved design or deterministic extension described by this requirement | Stories 1–6 independent tests; SC-009 |
| `UX-X-006` | Approved design or deterministic extension described by this requirement | Story 6 scenario 4; SC-002, SC-008 |
| `UX-X-007` | Approved design or deterministic extension described by this requirement | Story 4 scenarios 1–5; SC-005 |

Every normative ID is mapped above; dependencies in Assumptions and Dependencies define cross-spec consumers without transferring ownership.
