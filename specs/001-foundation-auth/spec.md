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

### Edge Cases

- Two simultaneous registrations for the same normalized email result in at most one account.
- Password and confirmation mismatch is rejected before persistence; the submitted password is never echoed or logged.
- Empty, malformed, excessively long, or non-normalizable identity fields produce actionable validation errors.
- A return destination that is external, protocol-relative, or otherwise unsafe is ignored in favor of a safe account destination.
- Expired, unknown, revoked, or tampered session references are treated as signed out and cleared safely.
- Repeated sign-out is harmless and does not restore an invalidated session.
- Disabled cookies prevent session establishment and produce a recoverable sign-in outcome rather than apparent success.
- Rate-limited authentication or registration attempts receive a stable retryable error without confirming account existence.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-AUTH-001 Registration**: Registration MUST require display name, email, password, and password confirmation; normalize email to lowercase; enforce unique email and configured password minimum; require matching passwords; securely hash the password before persistence; create an immediately active `CUSTOMER`; sign the user in automatically; and send no verification email.
- **FR-AUTH-002 Sign-in**: Sign-in MUST accept email and password and MUST use the same generic failure message, `Email hoặc mật khẩu không chính xác.`, for an unknown email and an incorrect password.
- **FR-AUTH-003 Session**: Sessions MUST use secure HTTP-only cookies, expose neither password hashes nor session secrets to the browser, expire after a configured period, persist across refresh while valid, and be cleared and invalidated on sign-out.
- **FR-AUTH-004 Account page**: The customer account area MUST display customer name, customer email, order-history access, and a sign-out action. Profile editing, email verification, and password recovery are excluded.
- **FND-001 Endpoint equivalence**: Equivalent server behavior MUST exist for registration, sign-in, sign-out, and current-session lookup regardless of final URL naming. Each behavior MUST validate input and return the shared response convention.
- **FND-002 Return destination**: Authentication initiated by a protected internal flow MUST preserve and honor a safe internal return destination after success; unsafe or external destinations MUST be rejected.
- **FND-003 Shared response contract**: Service operations MUST provide a predictable success or error shape, appropriate outcome status, stable machine-readable error codes where useful, actionable messages, and field errors where applicable; responses MUST NOT expose stack traces.
- **FND-004 Shared validation and authorization**: Shared validation rules MUST be applied server-side. Authentication, role, and ownership decisions MUST be enforced by trusted server behavior rather than UI visibility.
- **FND-005 Environment readiness**: Required configuration MUST be centrally validated per environment. Missing required production credentials MUST cause an explicit readiness failure, and public configuration MUST contain no secret.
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
- **Site Setting**: A centrally managed configuration value used by features without duplicating the same setting across unrelated surfaces.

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

## Assumptions and Dependencies

- The externally mandated baseline is a single Next.js TypeScript application using secure credentials-based server sessions, a PostgreSQL-compatible persistent store, secure password hashing, shared schema validation, and protected environment configuration.
- Production data is hosted in Neon PostgreSQL; local and automated integration environments may use a PostgreSQL-compatible local adapter. Production never silently falls back to local persistence.
- Production deployment is one Vercel project; required secrets are supplied through protected environment settings.
- No email delivery, email verification, password recovery, or social login is part of this feature.
- Feature 004 supplies real customer order history behind the account entry point and owns order ownership queries.
- Feature 008 consumes these shared contracts and verifies integrated form states, accessibility, abuse protection, setup, and deployment behavior without redefining authentication rules.

## Traceability

| Source IDs covered | Ownership | Dependencies |
|---|---|---|
| `FR-AUTH-001`–`FR-AUTH-004`; User role/data section `8.1 User`; public authentication endpoint equivalence; API response principles; `SEC-001`–`SEC-004`; `SEC-007`–`SEC-009`; registration acceptance criteria 12.1 | This spec owns identity, registration, session lifecycle, shared response/validation conventions, foundational authorization, secret/logging policy, and environment readiness. | Feature 004 provides order history and enforces order ownership. Feature 008 integrates and verifies UX, abuse controls, security, setup, and deployment. |
