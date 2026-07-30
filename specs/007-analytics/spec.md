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
- **ANL-001 Allowlist enforcement**: Unknown event names and fields outside the event-specific metadata schema MUST NOT be persisted as arbitrary analytics data.
- **ANL-002 Safe metadata bounds**: Event-specific metadata MUST be constrained by permitted keys, value types, nesting, and size. Unsafe fields MUST be rejected or removed before persistence and before logging.
- **ANL-003 Nonblocking capture**: Analytics write failure or excessive delay MUST NOT fail product display, navigation, cart actions, authentication success, committed order creation, or chatbot results/recovery.
- **ANL-004 Bounded summaries**: Analytics aggregation MUST run over explicit bounds and return bounded rankings/pagination rather than sending the complete event data set to the browser.
- **ANL-005 Frequent fallback integration**: Frequent fallback questions MUST come from Feature 006's `FALLBACK` query records. If that input is unavailable, analytics MUST distinguish unavailable from a verified zero count and keep independent summaries usable.
- **ANL-006 Authorization**: Event recording MUST validate only permitted public/customer events and their metadata. Summary and detailed operational analytics MUST verify `ADMIN` server-side.
- **ANL-007 Time semantics**: Event timestamps MUST be stored in UTC and presented using Vietnamese local-time semantics where displayed or bounded by calendar periods.
- **ANL-008 No external analytics dependency**: MVP event capture and summary MUST use first-party persistence and MUST NOT require an external analytics service or charting platform.

### Key Entities *(include if feature involves data)*

- **Analytics Event**: An allowlisted occurrence with event ID/name, session ID, optional user/page/product/order references, safe bounded metadata, and UTC creation time.
- **Analytics Summary**: A bounded read model of counts and ranked product/chatbot outcomes for admin use; it is derived rather than a second source of domain truth.
- **Fallback Frequency Input**: A bounded aggregation of Feature 006 Chatbot Queries whose exact result type is `FALLBACK`, including frequency and safe normalized/original examples.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 14 minimum event names are accepted with their valid schemas; unknown names create zero records.
- **SC-002**: Automated unsafe-metadata fixtures result in zero persisted passwords, hashes, full tokens, provider credentials, raw proof content, or unnecessary sensitive personal data.
- **SC-003**: Product display, navigation, authentication, committed order creation, and chatbot-result tests remain successful when analytics writes fail or time out.
- **SC-004**: For a known event fixture, every required count and product ranking equals the independently calculated expected value.
- **SC-005**: Summary responses are bounded and never include the full raw analytics event set; large-data tests stay within configured row/ranking limits.
- **SC-006**: Empty analytics data produces explicit zero/empty results for all available metrics with no false error.
- **SC-007**: Frequent fallback rankings include only `FALLBACK` query records and produce an explicit unavailable state when Feature 006 input cannot be read.
- **SC-008**: Direct customer access to admin summaries is denied in 100% of authorization tests, and no external analytics or chart dependency is required.

## Assumptions and Dependencies

- Production analytics persistence uses the same externally mandated Neon PostgreSQL data platform as other persistent data; analytics remains first-party.
- Feature 001 provides session/user identity, admin authorization, error conventions, UTC/local-time policy, and shared persistence foundation.
- Features 001–006 emit or request only allowlisted domain events; this feature owns acceptance, safe metadata filtering, persistence, and summaries, not their domain transactions.
- Feature 004 treats order events as best effort after its transaction. An `order_created` event can reference only a successfully persisted order.
- Feature 006 owns Chatbot Query records and fallback determination; this feature consumes its bounded fallback-frequency input and does not re-run chatbot matching.
- Feature 008 verifies nonblocking integration, route states, bounded-load behavior, security, and deployment without redefining event semantics.
- No external analytics platform, raw event export UI, or chart-library requirement is included in the MVP.

## Traceability

| Source IDs covered | Ownership | Dependencies |
|---|---|---|
| `FR-ANA-001`–`FR-ANA-003`; data section 8.12; analytics acceptance 12.8; analytics portions of `NFR-004`/`NFR-005` as integration inputs | This spec solely owns the event allowlist, Analytics Event validation/persistence, safe metadata, nonblocking capture contract, bounded summaries, and frequent-fallback consumption. | Domain features emit allowed events. Feature 006 owns fallback queries. Feature 008 verifies cross-feature nonblocking UX/security and bounded behavior. |
