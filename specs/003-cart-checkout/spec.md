# Feature Specification: Cart and Checkout Presentation

**Feature Branch**: `003-cart-checkout`

**Created**: 2026-07-30

**Status**: Draft

**Input**: Persistent local cart, authentication return, invalid-item recovery, and customer-facing checkout presentation through order submission outcomes.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Build and Keep a Cart (Priority: P1)

A visitor adds a product and optional variant, changes quantities, removes items, sees an informational subtotal, and keeps the cart through navigation and refresh on the same browser.

**Why this priority**: A dependable cart is the minimum bridge between catalog discovery and purchase intent.

**Independent Test**: Add repeated and distinct product/variant combinations, refresh and navigate, then adjust and remove items while verifying identity, quantity merging, totals, and persistence without authentication or order creation.

**Acceptance Scenarios**:

1. **Given** a visitor adds products to the cart, **When** the page is refreshed or the visitor registers, **Then** the cart remains available.
2. **Given** the same product and variant is added twice, **When** the second addition is accepted, **Then** the existing row quantity increases rather than a duplicate row appearing.
3. **Given** the same product is added with two different variants, **When** the cart displays, **Then** the variants remain distinct rows.
4. **Given** an item in the cart, **When** its quantity is increased, decreased, or removed, **Then** the cart and informational subtotal update immediately and persist.

---

### User Story 2 - Authenticate and Return to Checkout (Priority: P1)

A visitor who begins checkout is routed through registration or sign-in, returns to checkout afterward, and loses neither cart items nor valid selections.

**Why this priority**: Authentication is mandatory for ordering but must not interrupt the purchase journey.

**Independent Test**: Begin checkout signed out with an existing cart, complete registration and separately sign-in, then verify return to checkout with the unchanged cart.

**Acceptance Scenarios**:

1. **Given** a signed-out visitor has a cart, **When** checkout begins, **Then** authentication is requested and the cart remains intact.
2. **Given** registration succeeds from checkout, **When** immediate sign-in completes, **Then** the customer returns to checkout with the original cart.
3. **Given** sign-in fails, **When** the error is shown, **Then** the cart remains intact and retry is available.

---

### User Story 3 - Provide Delivery and Payment Details (Priority: P1)

A signed-in customer enters recipient and phone details, chooses pickup or a configured delivery method, sees the corresponding address and fee, chooses cash on delivery or bank transfer, and sees proof requirements only for bank transfer.

**Why this priority**: The checkout form must collect all information needed by the order authority while clearly explaining conditional requirements and totals.

**Independent Test**: Traverse every delivery/payment combination and verify required fields, read-only account email, configured fees and bank details, conditional address/proof UI, and continuously visible summary without persisting an order.

**Acceptance Scenarios**:

1. **Given** a signed-in customer opens checkout, **When** it loads, **Then** recipient name, phone, delivery method, payment method, and a read-only prefilled account email are available with an order summary.
2. **Given** pickup is selected, **When** the summary updates, **Then** the configured pickup location is shown, shipping fee is zero, and a detailed shipping address is not required.
3. **Given** inner-city or outer-city/province delivery is selected, **When** the method changes, **Then** the matching configured fixed fee updates the total and detailed address becomes required.
4. **Given** bank transfer is selected and a valid QR representation is configured, **When** payment details appear, **Then** bank name, account number, account holder, transfer guidance, the QR representation, and proof upload area are shown.
5. **Given** bank transfer is selected and QR is absent or invalid, **When** payment details appear, **Then** bank name, account number, account holder, transfer guidance, and proof upload remain usable with no blank or broken QR and checkout remains valid.
6. **Given** cash on delivery is selected, **When** checkout is reviewed, **Then** payment proof is not required and bank-transfer-only controls are hidden.

---

### User Story 4 - Recover from an Invalid Cart (Priority: P1)

Before order creation, current catalog validation identifies products or variants that became inactive, blocks submission, explains each affected selection, and preserves all other valid items.

**Why this priority**: Stale browser state must not create invalid orders or force a customer to rebuild a valid cart.

**Independent Test**: Deactivate one selected product or variant after it enters a mixed cart, attempt checkout, and verify precise blocking guidance and preservation of all valid items.

**Acceptance Scenarios**:

1. **Given** a product or variant became inactive after being added, **When** checkout validates the cart, **Then** order creation is prevented and the affected item is identified.
2. **Given** one invalid and multiple valid items, **When** the customer removes or changes the invalid item, **Then** all valid cart items and checkout entries remain available.
3. **Given** browser-displayed prices differ from current trusted prices, **When** checkout is submitted, **Then** the browser values do not determine the persisted order totals.

---

### User Story 5 - Submit Safely and Preserve Failure State (Priority: P1)

A customer submits once, sees an honest submitting state, cannot submit while a required proof is incomplete, and receives either a server-confirmed success summary or a recoverable failure that preserves cart, form, and proof state where possible.

**Why this priority**: The final purchase action must prevent accidental duplicates and never imply success before authoritative order creation.

**Independent Test**: With order-creation and upload outcomes available through their defined dependencies, exercise duplicate clicks, slow requests, successful creation, validation failure, storage failure, and retry while observing client-state preservation and authoritative handoff.

**Acceptance Scenarios**:

1. **Given** bank transfer is selected, **When** no valid proof has completed upload, **Then** the order-submit action is disabled or submission is rejected with a clear message.
2. **Given** a valid image is uploaded, **When** Google Drive and database persistence succeed, **Then** the UI displays a success state and the image record can be linked to the order.
3. **Given** upload fails, **When** the error occurs, **Then** the user can retry without re-entering checkout data.
4. **Given** valid checkout data, **When** submission starts, **Then** the initiating action is disabled, duplicate clicks do not initiate another independent submission, and an honest `Đang tạo đơn…` state is shown.
5. **Given** the server rejects order creation, **When** the error is returned, **Then** the cart and checkout form remain available and the success page is not displayed.
6. **Given** order creation succeeds, **When** the server-confirmed result arrives, **Then** the cart is cleared and the success page displays the returned order code and summary.

### Edge Cases

- Corrupt, unknown-version, or partially invalid persisted cart data is recovered without crashing; valid recognizable items are retained where safe.
- A cart exceeds a product's current maximum quantity; checkout identifies and requires correction rather than silently ordering the excess.
- A selected variant belongs to a different product, is inactive, or no longer exists; the row is flagged as invalid.
- Browser storage is unavailable or full; the current session remains usable and the limitation is communicated without claiming durable persistence.
- Delivery method changes after an address is entered; valid data is retained when possible, but hidden fields do not bypass current validation.
- Switching away from bank transfer removes the proof requirement but does not imply that an uploaded temporary proof is linked to an order.
- Network interruption after submission leaves success unknown; retry uses the same submission identity and delegates duplicate protection to Feature 004.
- A proof upload succeeds but order creation fails; the proof remains removable/retryable and is cleaned immediately or marked for cleanup by Features 004 and 005.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-CART-001 Local cart persistence**: The cart MUST be stored in browser local storage and persist across page navigation, browser refresh, registration, and sign-in. It does not synchronize across devices.
- **FR-CART-002 Cart item identity**: A cart item MUST be uniquely identified by product ID plus variant ID when applicable. Re-adding the same identity MUST increase its quantity rather than create an unnecessary duplicate row.
- **FR-CART-003 Cart management**: Customers MUST be able to increase quantity, decrease quantity, remove an item, view informational subtotal, continue shopping, and begin checkout. Browser calculations MUST NOT be authoritative for order persistence.
- **FR-CART-004 Invalid cart recovery**: Checkout MUST identify inactive or missing products/variants, prevent order creation, explain what must change, and preserve all other valid items.
- **FR-CHK-001 Authentication requirement**: A user MUST be signed in before submitting an order. A visitor starting checkout MUST retain the cart, pass through sign-in or registration, and return to checkout after successful authentication.
- **FR-CHK-002 Customer information**: Checkout MUST collect recipient name, phone number, delivery method, payment method, and detailed address when shipping is selected. Account email MUST be prefilled and read-only.
- **FR-CHK-003 Delivery methods**: Checkout MUST support configured pickup with no shipping fee, inner-city delivery with a fixed fee, and outer-city/province delivery with a fixed fee. Labels, pickup address, and fees MUST use central settings rather than duplicated values.
- **FR-CHK-004 Payment methods**: Checkout MUST support cash on delivery and bank transfer with proof upload. Bank transfer MUST show configured bank name, account number, holder, transfer guidance, and upload area. A QR representation MUST appear only when configured and valid; absent or invalid QR MUST produce no blank/broken media and MUST NOT invalidate checkout. Automatic transaction validation is excluded.
- **FR-CHK-X-001 Conditional presentation**: Address fields MUST be revealed and required only for shipping. Bank-transfer details and upload controls MUST be revealed only for transfer. The order summary MUST remain visible and update displayed shipping and final totals when delivery changes.
- **FR-CHK-X-002 Proof readiness**: Final submission MUST remain unavailable while a required proof is absent, invalid, uploading, or still being stored. Proof success MUST appear only after provider identity and image metadata are valid.
- **FR-CHK-X-003 Submission state**: After a valid submit begins, the initiating action MUST disable immediately, communicate submission, preserve its width, and prevent additional client submissions until success or recoverable failure.
- **FR-CHK-X-004 Failure preservation**: Order or upload failure MUST preserve the cart and valid form values, retain selected-file information where possible, show a specific inline error with retry, and never show the success page.
- **FR-CHK-X-005 Success handoff**: The cart MUST be cleared and success displayed only after Feature 004 confirms a persisted order, returning a human-readable order code and server-calculated summary.
- **FR-CHK-X-006 Submission identity**: Each logical checkout attempt MUST carry a stable customer-scoped submission identity through network retries. Feature 004 owns authoritative idempotency persistence and duplicate resolution.

### Key Entities *(include if feature involves data)*

- **Cart**: A versioned browser-local collection of cart items and persistence metadata; it is device-local and non-authoritative for prices.
- **Cart Item**: A product ID, optional variant ID, quantity, and cached display information. Product plus variant is its identity.
- **Checkout Draft**: Customer-entered recipient, phone, conditional address, selected delivery/payment methods, and reference to a completed temporary proof when required.
- **Checkout Submission**: One logical attempt identified consistently across retries and carrying cart identities and customer selections to Feature 004, never trusted browser totals.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cart contents survive navigation, refresh, successful registration, and successful sign-in in 100% of supported same-browser scenarios.
- **SC-002**: Re-adding an identical product/variant creates one row with the combined quantity; different variants remain separate in 100% of identity tests.
- **SC-003**: All three delivery methods and both payment methods show the correct conditional fields and centrally configured fee/details in representative checkout tests.
- **SC-004**: A mixed cart containing one inactive item creates zero orders, identifies the invalid item, and retains 100% of its valid items.
- **SC-005**: Bank-transfer submission cannot proceed until proof storage is confirmed; cash-on-delivery submission never requires proof.
- **SC-006**: Rapid repeated clicks initiate one logical client submission, and network retry retains the same submission identity.
- **SC-007**: For every simulated upload or order failure, cart and valid form data remain, success is absent, and a retry path is available.
- **SC-008**: For every confirmed successful order response, the cart clears exactly once and the displayed code and summary match the authoritative response.

## Assumptions and Dependencies

- Feature 001 provides registration, sign-in, current session, safe return destinations, shared form/error conventions, and central settings access.
- Feature 002 provides current product/variant identities, activity, availability, display details, integer-VND prices, and quantity limits.
- **Feature 004 is the sole owner of order creation**, trusted recalculation, transactionality, persisted idempotency, status, analytics handoff, and authoritative success. This feature owns checkout presentation and client state only.
- **Feature 005 is the sole owner of proof upload/storage**, private asset metadata, removal, and cleanup operations. This feature only presents and tracks the returned temporary asset reference.
- Feature 008 integrates and verifies the detailed upload state machine, route/form feedback, accessibility, responsiveness, and cross-feature recovery without duplicating cart or checkout domain rules.
- The externally mandated cart persistence mechanism is versioned browser local storage; cross-device cart synchronization is outside scope.

## Traceability

| Normative ID | Source clause or design extension | Story / measurable verification |
|---|---|---|
| `FR-CART-001` | Source 6.2 | Story 1 scenarios 1, 4 and Story 2 scenarios 1–3; SC-001 |
| `FR-CART-002` | Source 6.2 | Story 1 scenarios 2–3; SC-002 |
| `FR-CART-003` | Source 6.2 | Story 1 scenario 4; SC-002 |
| `FR-CART-004` | Source 6.2 | Story 4 scenarios 1–2; SC-004 |
| `FR-CHK-001` | Source 6.4 / checkout design | Story 2 scenarios 1–3; SC-001 |
| `FR-CHK-002` | Source 6.4 / checkout design | Story 3 scenario 1; SC-003 |
| `FR-CHK-003` | Source 6.4 / checkout design | Story 3 scenarios 2–3; SC-003 |
| `FR-CHK-004` | Source 6.4 / checkout design | Story 3 scenarios 4–6 and Story 5 scenarios 1–3; SC-003, SC-005, SC-007 |
| `FR-CHK-X-001` | Approved design or deterministic extension described by this requirement | Story 3 scenarios 2–6; SC-003 |
| `FR-CHK-X-002` | Approved design or deterministic extension described by this requirement | Story 5 scenarios 1–2; SC-005 |
| `FR-CHK-X-003` | Approved design or deterministic extension described by this requirement | Story 5 scenario 4; SC-006 |
| `FR-CHK-X-004` | Approved design or deterministic extension described by this requirement | Story 5 scenarios 3, 5; SC-007 |
| `FR-CHK-X-005` | Approved design or deterministic extension described by this requirement | Story 5 scenario 6; SC-008 |
| `FR-CHK-X-006` | Approved design or deterministic extension described by this requirement | Story 5 scenario 4 and network-retry edge case; SC-006 |

Every normative ID is mapped above; dependencies in Assumptions and Dependencies define cross-spec consumers without transferring ownership.
