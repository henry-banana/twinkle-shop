# Feature Specification: First-Party Analytics

**Feature Branch**: `007-analytics`

**Created**: 2026-07-30

**Status**: Draft

**Input**: Allowlisted first-party event logging, safe bounded metadata, nonblocking capture, and lightweight admin summaries including frequent chatbot fallback questions.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Record a Permitted Store Event Safely (Priority: P1)

When a visitor, customer, or admin performs a selected meaningful action, the application records an allowlisted first-party event with only relevant safe metadata and available session/user/domain identities.

**Why this priority**: Reliable, privacy-conscious event capture is the foundation for every summary and avoids an external analytics dependency.

**Independent Test**: Submit every allowed event with valid and intentionally unsafe metadata, plus unknown event names, and verify accepted fields, rejected/sanitized fields, identities, timestamps, and no external delivery.

**Acceptance Scenarios**:

1. **Given** a product page is viewed or an order is created, **When** the associated event is recorded, **Then** the admin analytics query can include it in the relevant count.
2. **Given** an allowlisted event with permitted metadata, **When** it is accepted, **Then** event identity, name, session, optional user/page/product/order references, safe metadata, and timestamp persist.
3. **Given** an unknown event name, **When** recording is requested, **Then** it is rejected or ignored without creating an arbitrary event record.
4. **Given** metadata includes a password, token, raw proof content, or unnecessary personal data, **When** validation runs, **Then** the sensitive values are not persisted.

---

### User Story 2 - Keep Core Journeys Working When Analytics Fails (Priority: P1)

Storefront navigation, product display, cart behavior, checkout/order success, and chatbot recovery continue even when analytics persistence is unavailable or slow.

**Why this priority**: Analytics is observational and must never become a dependency for buying or browsing.

**Independent Test**: Force analytics writes to fail or time out after representative core operations and verify their domain outcomes remain correct and user-visible behavior stays usable.

**Acceptance Scenarios**:

1. **Given** product display succeeds but its event write fails, **When** the page resolves, **Then** the product remains visible and usable.
2. **Given** an order transaction commits but `order_created` logging fails, **When** the result returns, **Then** the customer still receives successful order confirmation.
3. **Given** chatbot matching or fallback succeeds but analytics logging fails, **When** the response is displayed, **Then** the response remains available and chat recovery is unaffected.
4. **Given** analytics failure is recorded operationally, **When** logs are inspected, **Then** no sensitive metadata or raw proof content appears.

---

### User Story 3 - Review Lightweight Business Summaries (Priority: P2)

An admin requests bounded counts and ranked lists for product interest, cart activity, checkout, orders, chatbot outcomes, and frequent fallback questions, with clear empty and partial-data behavior.

**Why this priority**: Simple operational insight helps the shop improve products and approved answers without external analytics or chart complexity.

**Independent Test**: Seed known events and fallback query aggregates across a bounded period, verify every required count/ranking, then verify empty data and unavailable fallback input.

**Acceptance Scenarios**:

1. **Given** known analytics events exist, **When** an admin requests a summary, **Then** total product views, add-to-cart count, checkout-start count, order count, most-viewed products, most-added products, chatbot match count, and chatbot fallback count match the event data.
2. **Given** chatbot fallback query data is available, **When** frequent fallback questions are requested, **Then** a bounded frequency-ranked list is included.
3. **Given** no events exist for the requested bounds, **When** the summary loads, **Then** zero counts and meaningful empty lists appear rather than an error.
4. **Given** a normal customer requests admin analytics directly, **When** authorization is evaluated, **Then** access is denied.
5. **Given** fallback-query input is temporarily unavailable, **When** the rest of the summary succeeds, **Then** other metrics remain usable and fallback data has an explicit unavailable state rather than invented zeros.

### Edge Cases

- The same user action is retried; domain-defined event identity prevents clearly duplicated server-confirmed events where an operation already resolved, while genuine repeated browsing remains countable.
- Event metadata is deeply nested, oversized, or contains unexpected fields; it is bounded and schema-filtered rather than stored wholesale.
- Optional session, user, page, product, or order identity is unavailable; allowed events persist with only applicable fields.
- Referenced products are later deactivated or renamed; summaries remain countable and labels use safe current or fallback identity without failing.
- Ties in most-viewed, most-added, or frequent fallback lists use a stable order.
- Summary requests span excessive ranges or result sizes; bounds are enforced instead of loading/exporting all events.
- Analytics persistence is unavailable for a sustained period; core operations do not queue unbounded work or wait indefinitely.
- Event timestamps near a day boundary are stored in UTC and summarized/displayed consistently for Vietnamese local time.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-ANA-001 Event logging**: The application MUST persist selected first-party events. The minimum allowlist is `page_view`, `product_view`, `add_to_cart`, `remove_from_cart`, `checkout_started`, `registration_completed`, `login_completed`, `order_created`, `order_creation_failed`, `chatbot_opened`, `chatbot_question_submitted`, `chatbot_matched`, `chatbot_fallback`, and `instagram_clicked`.
- **FR-ANA-002 Event data**: An event MAY include event ID, allowlisted name, session ID, user ID when available, page path, product ID, order ID, bounded metadata, and timestamp. Metadata MUST NOT contain passwords, password hashes, full authentication tokens, provider credentials, full proof content, or unnecessary sensitive personal data.
- **FR-ANA-003 Analytics summary**: Admin MUST receive lightweight bounded outputs for total product views, add-to-cart count, checkout-start count, order count, most-viewed products, most-added products, chatbot match count, chatbot fallback count, and frequent fallback questions. Basic cards, lists, and tables are sufficient; no chart library is required.
- **FR-ANA-X-001 Allowlist enforcement**: Unknown event names and fields outside the event-specific metadata schema MUST NOT be persisted as arbitrary analytics data.
- **FR-ANA-X-002 Safe metadata bounds**: Event-specific metadata MUST be constrained by permitted keys, value types, nesting, and size. Unsafe fields MUST be rejected or removed before persistence and before logging.
- **FR-ANA-X-003 Nonblocking capture**: Analytics write failure or excessive delay MUST NOT fail product display, navigation, cart actions, authentication success, committed order creation, or chatbot results/recovery.
- **FR-ANA-X-004 Bounded summaries**: Analytics aggregation MUST run over explicit bounds and return bounded rankings/pagination rather than sending the complete event data set to the browser.
- **FR-ANA-X-005 Frequent fallback integration**: Frequent fallback questions MUST come from Feature 006's `FALLBACK` query records. If that input is unavailable, analytics MUST distinguish unavailable from a verified zero count and keep independent summaries usable.
- **FR-ANA-X-006 Authorization**: Event recording MUST validate only permitted public/customer events and their metadata. Summary and detailed operational analytics MUST verify `ADMIN` server-side.
- **FR-ANA-X-007 Time semantics**: Event timestamps MUST be stored in UTC and presented using Vietnamese local-time semantics where displayed or bounded by calendar periods.
- **FR-ANA-X-008 No external analytics dependency**: MVP event capture and summary MUST use first-party persistence and MUST NOT require an external analytics service or charting platform.
- **FR-ANA-X-009 Event contract enforcement**: Every event MUST follow the trigger, owning feature, trusted-emitter, required-data, and deduplication contract below. The server MUST derive session, available user, and trusted path context and validate referenced product/order/query identities rather than trusting arbitrary client metadata.

#### Event Contract

| Event | Trigger and owning feature | Trusted emitter | Required IDs/metadata | Dedupe semantics |
|---|---|---|---|---|
| `page_view` | A supported page becomes viewed; Feature 008 integration | Accepted client interaction | Client event UUID; server-derived session/user/path | Each accepted view; same UUID deduped on retry |
| `product_view` | Active product detail becomes viewed; Feature 002 | Accepted client interaction | Event UUID and valid product ID; server-derived context | Each accepted view; same UUID deduped |
| `add_to_cart` | Cart accepts an add/increase action; Feature 003 | Accepted client interaction | Event UUID, validated product ID, optional valid variant ID, quantity delta | Each accepted action; same UUID deduped |
| `remove_from_cart` | Cart accepts item removal; Feature 003 | Accepted client interaction | Event UUID, validated product ID, optional valid variant ID, removed quantity | Each accepted action; same UUID deduped |
| `checkout_started` | A cart enters checkout; Feature 003 | Accepted client interaction | Event UUID, server-derived session/user/path; item count only as bounded metadata | Each accepted start; same UUID deduped |
| `registration_completed` | Registration and immediate session creation succeed; Feature 001 | Server only | Successful operation identity and new user ID; no credential fields | Once per successful registration operation |
| `login_completed` | Credential sign-in and session creation succeed; Feature 001 | Server only | Successful operation identity and user ID; no credential fields | Once per successful sign-in operation |
| `order_created` | Order transaction commits; Feature 004 | Server only | Order ID, user ID, idempotency attempt identity; bounded total/payment-method metadata | Unique by order ID and logical idempotency attempt |
| `order_creation_failed` | Trusted order attempt reaches a terminal failure; Feature 004 | Server only | Idempotency attempt identity, user ID, safe error code; never proof/form contents | Once per terminal logical attempt outcome |
| `chatbot_opened` | Chat surface opens by accepted user action; Feature 006/008 | Accepted client interaction | Event UUID and server-derived session/user/path | Each accepted open; same UUID deduped |
| `chatbot_question_submitted` | A valid question is accepted; Feature 006 | Accepted client interaction | Event UUID and session; no raw question in analytics metadata | Each accepted question; same UUID deduped |
| `chatbot_matched` | Chatbot Query persists with `MATCHED`; Feature 006 | Server only from query record | Query ID, matched knowledge ID, safe score | Unique by query ID/result type |
| `chatbot_fallback` | Chatbot Query persists with `FALLBACK`; Feature 006 | Server only from query record | Query ID and safe score; original text remains governed by Chatbot Query | Unique by query ID/result type |
| `instagram_clicked` | User activates approved Instagram contact link; owning surface Feature 002, 003, or 006 | Accepted client interaction | Event UUID and server-derived session/user/path; bounded source surface | Each accepted click; same UUID deduped |

### Key Entities *(include if feature involves data)*

- **Analytics Event**: An allowlisted occurrence with event ID/name, session ID, optional user/page/product/order references, safe bounded metadata, and UTC creation time.
- **Analytics Summary**: A bounded read model of counts and ranked product/chatbot outcomes for admin use; it is derived rather than a second source of domain truth.
- **Fallback Frequency Input**: A bounded aggregation of Feature 006 Chatbot Queries whose exact result type is `FALLBACK`, including frequency and safe normalized/original examples.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 14 event contracts accept only their defined trigger/emitter/data shape; unknown names, client submissions for server-only events, and invalid domain identities create zero records.
- **SC-002**: Automated unsafe-metadata fixtures result in zero persisted passwords, hashes, full tokens, provider credentials, raw proof content, or unnecessary sensitive personal data.
- **SC-003**: Product display, navigation, authentication, committed order creation, and chatbot-result tests remain successful when analytics writes fail or time out.
- **SC-004**: For a known event fixture, every required count and product ranking equals the independently calculated expected value.
- **SC-005**: Summary responses are bounded and never include the full raw analytics event set; large-data tests stay within configured row/ranking limits.
- **SC-006**: Empty analytics data produces explicit zero/empty results for all available metrics with no false error.
- **SC-007**: Frequent fallback rankings include only `FALLBACK` query records and produce an explicit unavailable state when Feature 006 input cannot be read.
- **SC-008**: Direct customer access to admin summaries is denied in 100% of authorization tests, and no external analytics or chart dependency is required.
- **SC-009**: Replaying one client event UUID, auth operation, order/idempotency outcome, or chatbot query result produces one analytics record, while two independently accepted UI actions with distinct UUIDs produce two records.

## Assumptions and Dependencies

- Production analytics persistence uses the same externally mandated Neon PostgreSQL data platform as other persistent data; analytics remains first-party.
- Feature 001 provides session/user identity, admin authorization, error conventions, UTC/local-time policy, and shared persistence foundation.
- Features 001–006 emit or request only allowlisted domain events; this feature owns acceptance, safe metadata filtering, persistence, and summaries, not their domain transactions.
- Feature 004 treats order events as best effort after its transaction. An `order_created` event can reference only a successfully persisted order.
- Feature 006 owns Chatbot Query records and fallback determination; this feature consumes its bounded fallback-frequency input and does not re-run chatbot matching.
- Feature 008 defines analytics summary defaults of 30 days, maximum range of 366 days, and top-list limit of 20, and verifies nonblocking integration without redefining event semantics.
- No external analytics platform, raw event export UI, or chart-library requirement is included in the MVP.

## Traceability

| Normative ID | Source clause or design extension | Story / measurable verification |
|---|---|---|
| `FR-ANA-001` | Source 6.11 / analytics design | Story 1 scenarios 1–3; SC-001, SC-009 |
| `FR-ANA-002` | Source 6.11 / analytics design | Story 1 scenarios 2, 4; SC-002 |
| `FR-ANA-003` | Source 6.11 / analytics design | Story 3 scenarios 1–5; SC-004–SC-008 |
| `FR-ANA-X-001` | Approved design or deterministic extension described by this requirement | Story 1 scenario 3; SC-001 |
| `FR-ANA-X-002` | Approved design or deterministic extension described by this requirement | Story 1 scenario 4 and metadata edge case; SC-002 |
| `FR-ANA-X-003` | Approved design or deterministic extension described by this requirement | Story 2 scenarios 1–4; SC-003 |
| `FR-ANA-X-004` | Approved design or deterministic extension described by this requirement | Story 3 scenarios 1–3 and bounds edge case; SC-004–SC-006 |
| `FR-ANA-X-005` | Approved design or deterministic extension described by this requirement | Story 3 scenarios 2, 5; SC-007 |
| `FR-ANA-X-006` | Approved design or deterministic extension described by this requirement | Story 3 scenario 4; SC-008 |
| `FR-ANA-X-007` | Approved design or deterministic extension described by this requirement | Timestamp edge case; SC-004 |
| `FR-ANA-X-008` | Approved design or deterministic extension described by this requirement | Stories 1–3 independent tests; SC-008 |
| `FR-ANA-X-009` | Approved design or deterministic extension described by this requirement | Story 1 scenarios 2–3 and event-retry edge case; SC-001, SC-009 |

Every normative ID is mapped above; dependencies in Assumptions and Dependencies define cross-spec consumers without transferring ownership.
