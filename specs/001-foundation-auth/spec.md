# Feature Specification: Foundation and Authentication

**Feature Branch**: `001-foundation-auth`

**Created**: 2026-07-30

**Status**: Draft

**Input**: Foundation, credentials-based authentication, shared contracts, authorization, and environment readiness for the Twinkle Heart MVP.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Register and Continue Immediately (Priority: P1)

A visitor creates an account with a display name, email, password, and password confirmation. A valid registration creates an active customer account, signs the visitor in immediately, and returns them to the safe internal destination they were using, including checkout.

**Why this priority**: Immediate account activation is the entry point to purchasing and must not depend on email infrastructure that is outside MVP scope.

**Independent Test**: Submit valid registration data for an unused email and verify that an active `CUSTOMER` account and authenticated session exist, no verification or recovery step appears, and a safe checkout return destination is honored.

**Acceptance Scenarios**:

1. **Given** a visitor enters a unique valid email and valid password, **When** registration is submitted, **Then** a customer record is created, the password is hashed, the user is signed in immediately, and no email-verification step appears.
2. **Given** an existing email, **When** registration is submitted, **Then** no duplicate user is created and the UI shows a clear email conflict message.
3. **Given** an email containing uppercase characters, **When** registration succeeds, **Then** the email is stored and compared in lowercase form.
4. **Given** a public registration request attempts to select `ADMIN`, **When** it is processed, **Then** the account is created only as `CUSTOMER` or the request is rejected without creating an admin.

---

### User Story 2 - Sign In, Resume, and Sign Out (Priority: P1)

A returning customer signs in with email and password, keeps a valid session through navigation and refresh, can inspect their account identity, and can sign out completely.

**Why this priority**: Customers require a secure, durable session before checkout or order history can work.

**Independent Test**: Sign in with known credentials, retrieve the current account, refresh, then sign out and verify that protected access ends while invalid credentials always produce the same generic response.

**Acceptance Scenarios**:

1. **Given** valid customer credentials, **When** sign-in succeeds, **Then** a secure session is established and the customer is returned only to a validated internal destination.
2. **Given** either an unknown email or a wrong password, **When** sign-in fails, **Then** both cases return the generic message `Email hoặc mật khẩu không chính xác.` and do not reveal which value was wrong.
3. **Given** a valid unexpired session, **When** the browser refreshes, **Then** the customer remains signed in.
4. **Given** a signed-in customer, **When** sign-out completes, **Then** the server session and browser session reference are invalidated.

---

### User Story 3 - View Account Identity and Protected Navigation (Priority: P2)

A signed-in customer views their name, email, order-history entry point, and sign-out action. Visitors are directed to authenticate, while admin-only operations are denied to customers even when called directly.

**Why this priority**: The account surface confirms identity and establishes the authorization boundary consumed by later features.

**Independent Test**: Exercise account access as a visitor, customer, and admin, verifying identity display and server-side denial of direct admin requests by a customer.

**Acceptance Scenarios**:

1. **Given** a signed-in customer, **When** the account area loads, **Then** it displays the customer's name, email, order-history entry point, and sign-out action without exposing authentication secrets.
2. **Given** a normal customer, **When** the customer calls an admin endpoint directly, **Then** the server denies access.
3. **Given** an unauthenticated visitor, **When** a customer-only action is requested, **Then** the response identifies authentication as required without exposing protected data.

---

### User Story 4 - Receive Predictable and Safe Service Responses (Priority: P2)

Every feature can rely on one predictable success/error convention, shared validation behavior, authorization checks, and startup readiness that reports missing required configuration safely.

**Why this priority**: Consistent contracts and fail-fast readiness prevent later features from inventing incompatible foundations or leaking operational details.

**Independent Test**: Submit invalid and unauthorized requests and start each supported environment configuration, verifying stable response categories, field errors where applicable, no stack traces or secrets, and explicit readiness failures.

**Acceptance Scenarios**:

1. **Given** invalid registration or sign-in fields, **When** validation fails, **Then** the response uses the shared error shape with a stable machine-readable code and applicable field errors.
2. **Given** an unexpected server failure, **When** an error response is returned, **Then** it contains no stack trace, credential, password, session secret, or provider detail.
3. **Given** a production or externally integrated environment lacks required credentials, **When** readiness is evaluated, **Then** startup fails explicitly rather than silently using a local fallback.

---

### User Story 5 - Admin Manages Central Shop Settings (Priority: P2)

An admin reads and updates the shop's shared operational settings once so storefront, checkout, storage, and chatbot surfaces use the same current values without duplicated configuration.

**Why this priority**: Central settings let the shop operate core customer-facing details safely while keeping the P1 account and session path independent.

**Independent Test**: As an admin, read all configurable values, update each value with valid data, and verify that authorized consumers receive the current values; then submit invalid data and direct customer requests to verify predictable rejection with no partial change.

**Acceptance Scenarios**:

1. **Given** an authenticated admin, **When** settings are read, **Then** the response includes all 17 authoritative settings defined by the settings contract.
2. **Given** an admin submits valid changes, **When** the update succeeds, **Then** the new values become the single current source consumed by dependent features and success is reported only after persistence.
3. **Given** invalid settings or a failed update, **When** the error is returned, **Then** the shared predictable error shape identifies corrective action and no unreported partial update occurs.
4. **Given** a visitor or customer calls the settings administration behavior directly, **When** server authorization is evaluated, **Then** read/update administration is denied.
5. **Given** public storefront or checkout behavior needs a non-sensitive setting, **When** it requests configuration, **Then** only the applicable public value is returned and protected configuration remains undisclosed.

### Edge Cases

- Two simultaneous registrations for the same normalized email result in at most one account.
- Password and confirmation mismatch is rejected before persistence; the submitted password is never echoed or logged.
- Empty, malformed, excessively long, or non-normalizable identity fields produce actionable validation errors.
- A return destination that is external, protocol-relative, or otherwise unsafe is ignored in favor of a safe account destination.
- Expired, unknown, revoked, or tampered session references are treated as signed out and cleared safely.
- Repeated sign-out is harmless and does not restore an invalidated session.
- Disabled cookies prevent session establishment and produce a recoverable sign-in outcome rather than apparent success.
- Rate-limited authentication or registration attempts receive a stable retryable error without confirming account existence.
- Two admins update settings concurrently; each result is explicit, and consumers never receive an unreported mixture of partial values.
- A setting required by a consuming feature is absent or malformed; the consumer receives a predictable unavailable/configuration outcome rather than duplicating a hard-coded fallback.
- Sensitive operational configuration is never returned through public settings behavior even when its key is guessed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-AUTH-001 Registration**: Registration MUST require display name, email, password, and password confirmation; normalize email to lowercase; enforce unique email and configured password minimum; require matching passwords; securely hash the password before persistence; create an immediately active `CUSTOMER`; sign the user in automatically; and send no verification email.
- **FR-AUTH-002 Sign-in**: Sign-in MUST accept email and password and MUST use the same generic failure message, `Email hoặc mật khẩu không chính xác.`, for an unknown email and an incorrect password.
- **FR-AUTH-003 Session**: Sessions MUST use secure HTTP-only cookies, expose neither password hashes nor session secrets to the browser, expire after a configured period, persist across refresh while valid, and be cleared and invalidated on sign-out.
- **FR-AUTH-004 Account page**: The customer account area MUST display customer name, customer email, order-history access, and a sign-out action. Profile editing, email verification, and password recovery are excluded.
- **FR-AUTH-X-001 Endpoint equivalence**: Equivalent server behavior MUST exist for registration, sign-in, sign-out, and current-session lookup regardless of final URL naming. Each behavior MUST validate input and return the shared response convention.
- **FR-AUTH-X-002 Return destination**: Authentication initiated by a protected internal flow MUST preserve and honor a safe internal return destination after success; unsafe or external destinations MUST be rejected.
- **FR-AUTH-X-003 Shared response contract**: Service operations MUST provide a predictable success or error shape, appropriate outcome status, stable machine-readable error codes where useful, actionable messages, and field errors where applicable; responses MUST NOT expose stack traces.
- **FR-AUTH-X-004 Shared validation and authorization**: Shared validation rules MUST be applied server-side. Authentication, role, and ownership decisions MUST be enforced by trusted server behavior rather than UI visibility.
- **FR-AUTH-X-005 Environment readiness**: Required configuration MUST be centrally validated per environment. Missing required production credentials MUST cause an explicit readiness failure, and public configuration MUST contain no secret.
- **FR-SET-001 Configurable settings**: Admin MUST be able to read and edit every business setting in the authoritative settings contract. Each setting MUST have one current value and MUST NOT be duplicated across unrelated UI components.
- **FR-AUTH-X-006 Settings behavior**: Equivalent predictable server behavior MUST exist for authorized settings read/update regardless of final URL naming. Administration MUST verify `ADMIN`, validate all submitted values, avoid unreported partial updates, return the shared response convention, and expose each value only to the consumers allowed by the settings contract.

#### Authoritative Settings Contract

The first 12 keys preserve `FR-SET-001`; the pickup/delivery labels and optional QR value make `FR-CHK-003`/`FR-CHK-004` deterministic, and `chatbot_timeout_ms` defines the timeout already required by chatbot recovery.

| Key | Type, validation, and safe default | Visibility | Consumers |
|---|---|---|---|
| `shop_name` | Non-blank text, 1–100 characters; default `Twinkle Heart` | Public | Storefront, admin |
| `instagram_url` | Absolute HTTPS URL; default is the approved shop Instagram URL supplied during setup | Public | Storefront/contact/chatbot fallback, analytics click source, admin |
| `pickup_address` | Non-blank text, 1–300 characters; default is the approved pickup address supplied during setup | Authenticated checkout and admin | Checkout, order calculation/display, admin |
| `pickup_delivery_label` | Text, 1–80 characters; default `Nhận tại cửa hàng` | Checkout consumers and admin | Checkout, orders, admin |
| `inner_city_delivery_label` | Text, 1–80 characters; default `Giao hàng nội thành` | Checkout consumers and admin | Checkout, orders, admin |
| `outer_city_delivery_label` | Text, 1–80 characters; default `Giao hàng ngoại thành/tỉnh` | Checkout consumers and admin | Checkout, orders, admin |
| `inner_city_shipping_fee_vnd` | Integer VND, at least 0; default is the approved source/demo fee supplied during setup | Checkout consumers and admin | Checkout totals, trusted order calculation, admin |
| `outer_city_shipping_fee_vnd` | Integer VND, at least 0; default is the approved source/demo fee supplied during setup | Checkout consumers and admin | Checkout totals, trusted order calculation, admin |
| `bank_name` | Non-blank text, 1–100 characters; default supplied during secure setup | Authenticated checkout and admin | Bank-transfer checkout, order administration |
| `bank_account_number` | Text, 1–50 characters using configured account format; default supplied during secure setup | Authenticated checkout and admin | Bank-transfer checkout, admin |
| `bank_account_holder` | Non-blank text, 1–100 characters; default supplied during secure setup | Authenticated checkout and admin | Bank-transfer checkout, admin |
| `bank_transfer_instructions` | Text, 1–500 characters; default supplied during setup | Authenticated checkout and admin | Bank-transfer checkout, admin |
| `bank_transfer_qr` | Optional approved QR asset/reference or representation, maximum 500 characters; default absent | Authenticated checkout and admin | Bank-transfer checkout, admin |
| `chatbot_fallback_response` | Non-blank approved text, 1–500 characters; default is the source fallback response | Visible when returned by chatbot; editable by admin | Chatbot, admin |
| `chatbot_match_threshold` | Number from 0 through 1; default `0.55` | Server and admin only | Chatbot matcher/test, admin |
| `chatbot_timeout_ms` | Integer from 500 through 10,000 milliseconds; default `3000` | Server and admin only | Chatbot matcher/recovery, admin |
| `maximum_image_upload_bytes` | Integer from 1 through 4,194,304 bytes; default `4,194,304` (4 MB) | Upload clients and admin | Product/proof upload validation and presentation, admin |
- **SEC-001 Password security**: Passwords MUST never be stored in plain text. Password hashes MUST never be returned to the browser.
- **SEC-002 Server authorization**: All admin actions MUST verify the `ADMIN` role on the server. Hiding an admin button in the UI is not sufficient authorization.
- **SEC-003 Ownership checks**: The foundation MUST provide the authenticated identity needed for customer-order operations to verify that the signed-in customer owns the requested order; Feature 004 owns order query enforcement.
- **SEC-004 Input validation**: Server-side validation is mandatory for registration, login, product changes, checkout, order status updates, chatbot entry changes, and file-upload metadata. This feature owns the shared convention; each domain feature owns its rules.
- **SEC-007 Secret management**: Database credentials, authentication secrets, Google credentials, refresh tokens, and sensitive folder identifiers MUST remain in protected environment configuration and server-only behavior.
- **SEC-008 Basic abuse protection**: Authentication and registration contracts MUST support lightweight limits for repeated failed login attempts and excessive account creation without revealing account existence. Feature 008 owns cross-feature integration and verification of abuse protection.
- **SEC-009 Sensitive logging**: Logs MUST NOT contain passwords, password hashes, full authentication tokens, Google Drive credentials, or raw payment-proof image data.

### Key Entities *(include if feature involves data)*

- **User**: A person with a unique normalized email, display name, password hash, role (`CUSTOMER` or `ADMIN`), and creation/update times. Public registration always defaults to `CUSTOMER`.
- **Session**: A revocable, expiring authenticated relationship to one user. The browser possesses only an opaque session reference; authentication secrets are not exposed.
- **Site Setting**: One of the 17 authoritative contract entries, identified by key and containing its validated typed value, visibility policy, update time, and updating admin identity.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of successful public registrations create exactly one active `CUSTOMER`, establish a session immediately, and show no email-verification step.
- **SC-002**: Duplicate normalized-email registration attempts create zero additional users in sequential and concurrent tests.
- **SC-003**: Unknown-email and wrong-password attempts are indistinguishable by user-visible message and response structure in 100% of authentication tests.
- **SC-004**: A valid session survives navigation and refresh, while sign-out and expiry block subsequent protected access in 100% of lifecycle scenarios.
- **SC-005**: Direct customer requests to sampled admin operations are denied in 100% of authorization tests.
- **SC-006**: Automated response and log scans find zero password values, password hashes, full session tokens, provider credentials, or stack traces.
- **SC-007**: Every required authentication behavior—register, sign in, sign out, and current session—passes an independent contract scenario using the same success/error convention.
- **SC-008**: Every supported production-readiness test either reports all mandatory configuration present or fails before serving traffic with a non-secret diagnostic.
- **SC-009**: An authorized admin can read and edit all 17 settings, and every dependent surface observes the same current values without a second independently maintained copy.
- **SC-010**: Invalid settings and non-admin settings-administration requests persist zero changes and return the shared predictable error structure in 100% of representative scenarios.
- **SC-011**: Public settings reads expose 100% of required non-sensitive consumer values and zero protected environment values or administration-only data.
- **SC-012**: Account identity displays name, normalized email, order-history access, and sign-out action with zero password hashes or session secrets in the response.
- **SC-013**: Lightweight abuse verification reaches the Feature 008 default limit for failed login and excessive registration without revealing whether an account exists.

## Assumptions and Dependencies

- The exact externally mandated baseline is Next.js with TypeScript in a single repository, deployed as one Vercel project; all backend behavior uses Next.js server-side capabilities rather than a separate service.
- Production persistence is Neon PostgreSQL accessed through Drizzle ORM. Local and automated integration environments may use a PostgreSQL-compatible local adapter, but production never silently falls back to local persistence.
- Styling uses Tailwind CSS; validation uses Zod; forms use React Hook Form; passwords are hashed with Argon2 or bcrypt; and authentication uses credential-based accounts with secure server sessions.
- Production image storage is Google Drive; chatbot answers come from deterministic database-backed matching with no LLM; analytics is first-party event persistence in Neon PostgreSQL.
- Required secrets are supplied through protected Vercel environment settings and remain server-only.
- No email delivery, email verification, password recovery, or social login is part of this feature.
- Feature 001 owns `FR-SET-001`; Features 002–007 consume its authoritative applicable settings and MUST NOT create competing copies.
- Feature 004 supplies real customer order history behind the account entry point and owns order ownership queries.
- Feature 008 consumes these shared contracts and verifies integrated form states, accessibility, abuse protection, setup, and deployment behavior without redefining authentication or settings rules.

## Traceability

| Normative ID | Source clause or design extension | Story / measurable verification |
|---|---|---|
| `FR-AUTH-001` | Source 6.3 / approved auth design | Story 1 scenarios 1–4; SC-001–SC-002 |
| `FR-AUTH-002` | Source 6.3 / approved auth design | Story 2 scenarios 1–2; SC-003 |
| `FR-AUTH-003` | Source 6.3 / approved auth design | Story 2 scenarios 1, 3–4; SC-004, SC-006 |
| `FR-AUTH-004` | Source 6.3 / approved auth design | Story 3 scenario 1; SC-012 |
| `FR-AUTH-X-001` | Approved design or deterministic extension described by this requirement | Stories 1–2; Story 2 scenarios 1–4; SC-007 |
| `FR-AUTH-X-002` | Approved design or deterministic extension described by this requirement | Story 1 independent test; Story 2 scenario 1; SC-004 |
| `FR-AUTH-X-003` | Approved design or deterministic extension described by this requirement | Story 4 scenarios 1–2; SC-006–SC-007 |
| `FR-AUTH-X-004` | Approved design or deterministic extension described by this requirement | Story 1 scenarios 2–4 and Story 3 scenarios 2–3; SC-002, SC-005 |
| `FR-AUTH-X-005` | Approved design or deterministic extension described by this requirement | Story 4 scenario 3; SC-008 |
| `FR-SET-001` | Source 6.10 and data 8.13 | Story 5 scenarios 1–5; SC-009–SC-011 |
| `FR-AUTH-X-006` | Approved design or deterministic extension described by this requirement | Story 5 scenarios 2–5; SC-009–SC-011 |
| `SEC-001` | Source security section 10 | Story 1 scenario 1 and Story 3 scenario 1; SC-001, SC-006 |
| `SEC-002` | Source security section 10 | Story 3 scenario 2 and Story 5 scenario 4; SC-005, SC-010 |
| `SEC-003` | Source security section 10 | Foundation identity contract consumed by Feature 004 Story 3 scenarios 1–2; Feature 004 SC-005 |
| `SEC-004` | Source security section 10 | Story 1 scenarios 2–4 and Story 4 scenario 1; SC-002, SC-007 |
| `SEC-007` | Source security section 10 | Story 4 scenarios 2–3; SC-006, SC-008 |
| `SEC-008` | Source security section 10 | Authentication rate-limit edge case; Feature 008 Story 5 scenario 1; SC-013 and Feature 008 SC-007 |
| `SEC-009` | Source security section 10 | Story 4 scenario 2; SC-006 |

Every normative ID is mapped above; dependencies in Assumptions and Dependencies define cross-spec consumers without transferring ownership.
