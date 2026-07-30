# Feature Specification: Order Persistence and Management

**Feature Branch**: `004-order-management`

**Created**: 2026-07-30

**Status**: Draft

**Input**: Trusted transactional order creation, customer-owned order history, admin processing, exact statuses, payment-proof review, and immutable history.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create Exactly One Trusted Order (Priority: P1)

A signed-in customer submits cart identities and checkout choices. The order authority loads current catalog and settings data, validates availability and proof, calculates integer-VND totals, and persists exactly one complete order with item snapshots and initial history.

**Why this priority**: A trustworthy, real order is the MVP's central business outcome.

**Independent Test**: Submit a valid order request with browser totals intentionally altered, then verify one transactionally complete order, trusted totals, snapshots, unique code, initial status/history, and repeat behavior under duplicate submissions.

**Acceptance Scenarios**:

1. **Given** a signed-in customer has valid available products in the cart, **When** checkout is submitted successfully, **Then** exactly one order and its order items are persisted, the server-calculated total is stored, and an authoritative order code and summary are returned so Feature 003 can clear the cart.
2. **Given** browser-supplied prices or fees differ from current catalog and settings, **When** the order is created, **Then** stored subtotal, shipping fee, and total use current trusted values.
3. **Given** the same customer submission identity is repeated by clicks or network retries, **When** processing completes, **Then** at most one order exists and a completed retry resolves to the same successful order result.
4. **Given** bank transfer is selected without a valid owned uploaded proof, **When** submission is processed, **Then** no order is created and the proof requirement is explained.
5. **Given** cash on delivery is selected, **When** order creation succeeds, **Then** proof state is `NOT_REQUIRED`; a valid bank-transfer proof begins as `UPLOADED`.

---

### User Story 2 - Recover Cleanly from Failed Creation (Priority: P1)

If validation, availability, proof linking, or persistence fails, the order authority returns no successful result, commits no partial order, and provides a typed retryable or corrective error. Any unlinked uploaded proof is removed or made eligible for cleanup.

**Why this priority**: Authoritative failure consistency prevents ghost orders, partial records, and orphaned private files; Features 003 and 008 own presentation and recovery composition.

**Independent Test**: Cause validation, availability, proof-linking, and persistence failures and verify no authoritative success result, atomic rollback, typed retryable/corrective outcomes, idempotent retry disposition, and cleanup handoff.

**Acceptance Scenarios**:

1. **Given** trusted validation or availability rejects order creation, **When** the operation returns, **Then** no successful order result is returned and the typed error identifies whether correction or retry is required.
2. **Given** order persistence fails after writes begin, **When** the operation ends, **Then** no partial order, item set, proof revision, or status history is committed and no successful result is returned.
3. **Given** a proof was uploaded but cannot be linked because order creation fails, **When** cleanup is evaluated, **Then** the unlinked asset is removed immediately or explicitly marked temporary and cleanup-eligible.
4. **Given** a prior logical attempt failed without creating an order, **When** its submission identity is retried, **Then** the authority either permits the retry or returns a typed conflict without creating an unreported duplicate.

---

### User Story 3 - Customer Reviews Own Orders (Priority: P1)

A customer views summaries and details for orders owned by their account only, including captured products and variants, totals, delivery, payment, proof state, current exact status, and Vietnamese-local display time.

**Why this priority**: Customers need trustworthy post-purchase confirmation and progress without seeing anyone else's data.

**Independent Test**: Create orders for two customers and verify each list/detail scope, required fields, snapshots after catalog edits, and denial when an order ID is changed to another customer's.

**Acceptance Scenarios**:

1. **Given** two customers have orders, **When** either requests their history, **Then** only orders belonging to that signed-in account are returned.
2. **Given** a customer changes an order identifier to another customer's order, **When** detail is requested, **Then** access is denied without exposing the order.
3. **Given** a product is later edited or deactivated, **When** an earlier order is viewed, **Then** captured product name, variant name, unit price, quantity, and line total remain readable.
4. **Given** a customer opens order detail, **When** it loads, **Then** all required order, item, delivery, payment, proof, total, and current-status fields are shown.

---

### User Story 4 - Admin Finds and Processes Orders (Priority: P2)

An admin pages, searches, filters, and inspects all orders, reviews private transfer proof, changes an order through allowed statuses with an optional internal note, and receives server-confirmed feedback.

**Why this priority**: The shop team must be able to operate fulfillment and resolve payment proof.

**Independent Test**: As admin, locate representative orders using every search/filter dimension, inspect one, perform valid and invalid status transitions, and verify atomic history and customer-visible state.

**Acceptance Scenarios**:

1. **Given** many orders, **When** the admin list loads, **Then** it is paginated, newest first by default, searchable by order code/customer email/customer name/phone, and filterable by order status and payment method.
2. **Given** an admin changes an order status, **When** the update succeeds, **Then** the order status and a status-history record are persisted and the customer sees the new state.
3. **Given** status saving is in progress, **When** the admin activates the control again, **Then** duplicate updates are prevented.
4. **Given** a status save fails, **When** the error appears, **Then** the prior visible state is restored and retry is available.
5. **Given** a customer calls an admin order operation directly, **When** authorization is evaluated, **Then** access is denied.
6. **Given** an admin views any order, **When** ordinary administration actions are evaluated, **Then** no physical-delete action is available; cancellation or controlled test marking is used instead.

---

### User Story 5 - Admin Reviews Transfer Proof (Priority: P2)

For a bank-transfer order, an admin privately views the linked proof and marks it accepted or rejected, with an optional internal rejection note, while the customer sees a simple proof state separate from order status.

**Why this priority**: Manual transfer review replaces automated bank verification, which is outside scope.

**Independent Test**: Review an uploaded proof as admin, accept and reject in separate fixtures, verify state/history behavior and customer display, and verify customers cannot retrieve another customer's proof.

**Acceptance Scenarios**:

1. **Given** a bank-transfer order has an `UPLOADED` proof, **When** an admin accepts it, **Then** proof state becomes `ACCEPTED` without implicitly changing the order status.
2. **Given** an admin rejects an uploaded proof, **When** an optional internal note is supplied, **Then** state becomes `REJECTED`, the note is retained for administration, and the customer sees the simple rejected state.
3. **Given** a cash-on-delivery order, **When** detail is viewed, **Then** proof state remains `NOT_REQUIRED` and proof-review actions are unavailable.
4. **Given** a non-admin requests private proof content, **When** access is evaluated, **Then** the content is not returned.

---

### User Story 6 - Customer Replaces a Rejected Proof (Priority: P2)

A customer whose bank-transfer proof was rejected uploads a replacement for that same owned order. The replacement is verified as owned, private, ready, and unlinked elsewhere before atomically replacing the order's proof reference and returning proof state to `UPLOADED`; the order status does not change automatically.

**Why this priority**: Re-upload provides a safe recovery path for a rejected transfer without conflating payment review with fulfillment status.

**Independent Test**: For a customer-owned bank-transfer order in `REJECTED` proof state, submit a valid replacement and verify relinking and `REJECTED -> UPLOADED`; then attempt another customer's, already-linked, invalid-category, and non-ready assets and verify no change.

**Acceptance Scenarios**:

1. **Given** a customer owns a bank-transfer order whose proof state is `REJECTED` and owns a new ready private proof, **When** replacement succeeds, **Then** the new proof is linked as the active revision, the former revision is retained as superseded, and proof state transitions to `UPLOADED`.
2. **Given** proof replacement succeeds, **When** the order is read, **Then** its order status is unchanged, the replacement awaits a new admin review, and the prior proof/review remains available to authorized administration as immutable history.
3. **Given** the replacement asset belongs to another user, is public/product imagery, is incomplete, or is linked to another order, **When** replacement is requested, **Then** the request is denied and the current proof reference and `REJECTED` state remain unchanged.
4. **Given** a customer attempts replacement for another customer's order or for a proof not in `REJECTED`, **When** ownership/state validation runs, **Then** no order or proof relationship changes.
5. **Given** an admin opens the order after a successful replacement, **When** proof review is displayed, **Then** the newly linked `UPLOADED` proof is available for accept/reject review without an automatic order-status transition.

### Edge Cases

- An order code collision is resolved without committing duplicate or partial orders.
- A product, variant, delivery method, or proof changes between client validation and trusted calculation; the current trusted state wins and an actionable error is returned when invalid.
- A submitted variant does not belong to the submitted product; creation is rejected.
- Quantity below 1, above the current product maximum, or producing an invalid amount is rejected.
- An idempotency key reused by another customer or for materially different input cannot expose or overwrite the first result.
- An attempt already in progress returns a retry/conflict outcome instead of starting a second transaction.
- Concurrent admin status changes allow only a valid current-state transition; each committed transition records the true previous state.
- `COMPLETED` and `CANCELLED` are terminal; no later ordinary transition is accepted.
- Orders and order-linked proofs cannot be physically deleted through normal admin actions.
- Two replacement requests race for one rejected proof; at most one current proof link wins, and the losing request cannot orphan an asset without a cleanup outcome.
- Replacement persistence fails after validation; the former proof reference and `REJECTED` state remain intact, and the unlinked new asset remains removable/eligible for cleanup.
- Analytics failure after a committed order never converts the order result to failure.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-CHK-005 Server-side order calculation**: At submission, the order authority MUST load current products and variants, reject inactive or invalid selections, use trusted catalog prices rather than browser prices, calculate subtotal, derive shipping fee from the selected configured delivery method, calculate final total, validate proof requirements and ownership, and generate a unique human-readable order code.
- **FR-CHK-006 Idempotent submission**: Repeated clicks, retries, and slow-network replays MUST NOT create duplicate orders. Duplicate protection MUST be authoritative and customer-scoped; a repeated completed logical submission MUST resolve to the existing successful result.
- **FR-CHK-007 Successful order**: Successful creation MUST commit the order, all order-item snapshots, applicable initial proof revision, and initial status/history as one complete result; save the initial status; attempt an `order_created` analytics event; and return the authoritative persisted order code and server-calculated summary. Feature 003 solely owns clearing the browser cart after receiving that result.
- **FR-CHK-008 Failed order**: Failed creation MUST return a typed retryable or corrective error, MUST NOT return an authoritative successful order result, MUST commit no partial order records, and MUST cause an unlinked uploaded proof to be removed immediately or marked temporary and cleanup-eligible through Feature 005. Feature 003 owns cart/form/success-page presentation; Feature 008 verifies end-to-end recovery.
- **FR-ORD-001 Order statuses**: The only MVP order statuses are `PENDING_CONFIRMATION`, `CONFIRMED`, `PREPARING`, `SHIPPING`, `COMPLETED`, and `CANCELLED`. Initial status MUST be `PENDING_CONFIRMATION`. Allowed transitions are `PENDING_CONFIRMATION` to `CONFIRMED` or `CANCELLED`; `CONFIRMED` to `PREPARING` or `CANCELLED`; `PREPARING` to `SHIPPING` or `CANCELLED`; and `SHIPPING` to `COMPLETED`. `COMPLETED` and `CANCELLED` are terminal.
- **FR-ORD-002 Payment-proof review**: Bank-transfer proof MUST begin unverified as `UPLOADED`; admin MUST be able to view it privately and mark it `ACCEPTED` or `REJECTED`; rejection MAY retain an internal note; and customers MUST see a simple proof state. The exact proof states are `NOT_REQUIRED`, `UPLOADED`, `ACCEPTED`, and `REJECTED`. A customer MAY replace a rejected proof for their own bank-transfer order; successful ownership/readiness validation and atomic relinking MUST produce `REJECTED -> UPLOADED`, preserve the superseded revision and its review immutably, make the replacement available for renewed admin review, and MUST NOT change order status automatically.
- **FR-ORD-003 Customer order history**: Customers MUST view only their own order summaries, each showing order code, creation time, total, payment method, and current status.
- **FR-ORD-004 Order detail**: Customer detail MUST show order code, created date, current status, product lines, selected variants, captured quantity and unit price, subtotal, shipping fee, total, recipient/delivery information, payment method, and proof state.
- **FR-ORD-005 Order status history**: Every successful admin status change MUST atomically record order ID, previous status, new status, admin ID, optional note, and timestamp.
- **FR-ORD-006 Order deletion**: Orders MUST NOT be physically deleted through the MVP admin UI. Test orders are handled outside ordinary UI deletion by cancellation or controlled test marking.
- **FR-ADM-ORD-001 Order list**: Admin order listing MUST use pagination; search order code, customer email, customer name, or phone; filter by exact order status and payment method; and sort newest first by default.
- **FR-ADM-ORD-002 Order detail actions**: Admin MUST be able to inspect customer/delivery data, item lines and totals, view private proof for transfer orders, update status, add an internal status note, and accept or reject proof. After customer replacement, admin review MUST target the newly linked `UPLOADED` proof.
- **FR-ADM-ORD-003 Safe updates**: Status controls MUST disable while saving, prevent duplicate submissions, show server-confirmed success, and restore the previous visible state on failure.
- **FR-ORD-X-001 Trusted ownership**: Every customer list/detail and rejected-proof replacement request MUST be scoped by authenticated customer identity. Replacement MUST accept only an asset owned by that customer, private payment-proof category, completely stored, and not linked to another order. Every admin order/proof action MUST verify `ADMIN` on the server.
- **SEC-005 Price trust boundary**: The server MUST never trust product price, shipping fee, subtotal, or total supplied by the browser; current trusted catalog and setting values determine persisted amounts.
- **FR-ORD-X-002 Transaction consistency**: Order, item snapshots, initial proof revision, and initial status history MUST commit atomically or not at all. Money MUST be integer VND; timestamps MUST be stored in UTC and displayed in Vietnamese local time.
- **FR-ORD-X-003 Nonblocking analytics**: Order creation MUST attempt required analytics but an analytics write failure MUST NOT block or roll back an otherwise successful order.
- **FR-ORD-X-004 Immutable proof revisions**: Every submitted proof linked to an order MUST remain an immutable revision for at least the lifetime of that order. Exactly one revision is active. Replacement MUST atomically mark the prior active revision superseded and make the new owned asset the active `UPLOADED` revision; superseded assets are historical order links, never orphan-cleanup candidates, and cannot be normally deleted.
- **FR-ORD-X-005 Proof review record**: Each accept or reject decision MUST create an immutable review containing order ID, proof revision ID, admin actor, result (`ACCEPTED` or `REJECTED`), optional note, and timestamp. A new revision has no review until an admin decides it. Concurrent or failed replacement MUST preserve the old active revision; an unlinked failed new asset remains temporary and cleanup-eligible under Feature 005.

### Key Entities *(include if feature involves data)*

- **Order**: A customer-owned purchase with unique human-readable code, recipient/delivery/payment fields, exact order and proof statuses, optional proof reference, integer-VND subtotal/shipping/total, and lifecycle times.
- **Order Item**: A product/variant line belonging to one order, retaining product and optional variant IDs plus immutable name, unit-price, quantity, and line-total snapshots.
- **Order Status History**: An immutable record of initial state or an admin transition, including true previous/new statuses, actor, optional internal note, and time.
- **Order Submission Identity**: A customer-scoped record of one logical creation attempt, its request consistency, processing outcome, and any existing successful order result.
- **Payment Proof Revision**: An immutable order-owned link to one private Image Asset, with revision identity, submission time, active/superseded state, and superseding revision when applicable. Exactly one revision per bank-transfer order is active.
- **Payment Proof Review**: An immutable admin decision for one proof revision, retaining actor, `ACCEPTED`/`REJECTED` result, optional note, and decision time.
- **Image Asset Reference**: A private proof asset supplied and governed by Feature 005; the order authority verifies uploader ownership, category, readiness, and link state before creating a revision.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every valid checkout fixture, exactly one order, all expected item snapshots, one initial status-history record, and any required proof link commit together.
- **SC-002**: Altering any browser price, subtotal, shipping fee, or total changes zero persisted monetary values; 100% use trusted current catalog/settings data.
- **SC-003**: Ten rapid duplicate submissions and representative network replays for one logical attempt produce exactly one order and one stable successful result.
- **SC-004**: Injected failures at each transaction stage leave zero partial orders, items, proof links, or initial histories.
- **SC-005**: Cross-customer order list/detail access and non-admin order/proof administration are denied in 100% of authorization tests.
- **SC-006**: 100% of status fixtures use only the six exact statuses, begin at `PENDING_CONFIRMATION`, reject invalid/terminal transitions, and create one history record per successful change.
- **SC-007**: Proof review uses only the four exact proof states; every valid rejected-proof replacement produces `REJECTED -> UPLOADED`, relinks only an eligible customer-owned asset, and changes zero order statuses implicitly.
- **SC-008**: An analytics-write failure leaves a committed order successful and retrievable in every isolation scenario.
- **SC-009**: Invalid cross-owner, wrong-category, incomplete, already-linked, or wrong-state replacement attempts change zero proof references and zero proof/order statuses.
- **SC-010**: Every successful replacement retains the prior proof/review as immutable history, leaves exactly one active revision, and protects all order-linked revisions from normal deletion for the order lifetime.
- **SC-011**: Failed or losing concurrent replacements preserve the prior active revision; any unlinked new asset remains identifiable as temporary and cleanup-eligible rather than becoming an untracked orphan.
- **SC-012**: Ordinary admin behavior performs zero physical order deletions and presents no physical-delete action for any order state.

## Assumptions and Dependencies

- Feature 001 provides authenticated user/admin identity, server authorization guards, shared validation/error contracts, central settings, and database foundations.
- Feature 002 provides current products, variants, activity, quantity maximums, integer-VND prices, and supports the reference checks used for safe product deletion.
- Feature 003 owns browser cart/checkout presentation, generates and retains a logical submission identity, preserves failure state, clears only on this feature's confirmed success, and displays the returned summary.
- Feature 005 owns private proof upload, authorized retrieval, deletion, and cleanup. This feature owns validation of proof relevance/ownership and atomic linking to an order.
- Feature 007 owns analytics persistence and summaries; order writes call it as best effort only.
- Feature 008 verifies integrated duplicate prevention, recovery UX, end-to-end ownership/security, and deployment behavior without duplicating this order authority.
- The externally mandated persistent production store is Neon PostgreSQL; transactional semantics and constraints must also be testable with a PostgreSQL-compatible local integration environment.

## Traceability

| Normative ID | Source clause or design extension | Story / measurable verification |
|---|---|---|
| `FR-CHK-005` | Source 6.4 / checkout design | Story 1 scenarios 1–2, 4–5; SC-001–SC-002 |
| `FR-CHK-006` | Source 6.4 / checkout design | Story 1 scenario 3 and Story 2 scenario 4; SC-003 |
| `FR-CHK-007` | Source 6.4 / checkout design | Story 1 scenarios 1, 5; SC-001, SC-008 |
| `FR-CHK-008` | Source 6.4 / checkout design | Story 2 scenarios 1–4; SC-004, SC-011 |
| `FR-ORD-001` | Source 6.5 / order design | Story 4 scenarios 2–4; SC-006 |
| `FR-ORD-002` | Source 6.5 / order design | Story 5 scenarios 1–3 and Story 6 scenarios 1–5; SC-007, SC-009–SC-011 |
| `FR-ORD-003` | Source 6.5 / order design | Story 3 scenarios 1–2; SC-005 |
| `FR-ORD-004` | Source 6.5 / order design | Story 3 scenarios 3–4; Story 3 independent test |
| `FR-ORD-005` | Source 6.5 / order design | Story 4 scenario 2; SC-006 |
| `FR-ORD-006` | Source 6.5 / order design | Story 4 scenario 6 and order-deletion edge case; SC-012 |
| `FR-ADM-ORD-001` | Source 6.9 | Story 4 scenario 1; Story 4 independent test |
| `FR-ADM-ORD-002` | Source 6.9 | Story 4 scenario 2 and Story 5 scenarios 1–2, 4; SC-006–SC-007 |
| `FR-ADM-ORD-003` | Source 6.9 | Story 4 scenarios 3–4; SC-006 |
| `FR-ORD-X-001` | Approved design or deterministic extension described by this requirement | Story 3 scenarios 1–2, Story 5 scenario 4, and Story 6 scenarios 3–4; SC-005, SC-009 |
| `SEC-005` | Source security section 10 | Story 1 scenario 2; SC-002 |
| `FR-ORD-X-002` | Approved design or deterministic extension described by this requirement | Story 1 scenario 1 and Story 2 scenario 2; SC-001, SC-004 |
| `FR-ORD-X-003` | Approved design or deterministic extension described by this requirement | Analytics-failure edge case; SC-008 |
| `FR-ORD-X-004` | Approved design or deterministic extension described by this requirement | Story 6 scenarios 1–4; SC-010–SC-011 |
| `FR-ORD-X-005` | Approved design or deterministic extension described by this requirement | Story 5 scenarios 1–2 and Story 6 scenarios 1–2, 5; SC-007, SC-010 |

Every normative ID is mapped above; dependencies in Assumptions and Dependencies define cross-spec consumers without transferring ownership.
