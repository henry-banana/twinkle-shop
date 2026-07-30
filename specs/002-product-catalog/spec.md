# Feature Specification: Product Catalog and Administration

**Feature Branch**: `002-product-catalog`

**Created**: 2026-07-30

**Status**: Draft

**Input**: Public catalog, product administration, catalog entities, image relationships, safe deletion, and corrected demo products.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse Active Products and Bestsellers (Priority: P1)

A visitor opens the branded homepage and shop, sees only active products, and can narrow the catalog by active category or explicit bestseller designation with clear loading, empty, image-failure, and data-error states.

**Why this priority**: Discovering purchasable products is the storefront's core value and prerequisite for cart use.

**Independent Test**: Prepare active, inactive, bestseller, and categorized products; verify homepage and shop results, filters, retryable errors, loading skeletons, and an empty result without requiring cart or checkout.

**Acceptance Scenarios**:

1. **Given** active and inactive products exist, **When** the shop loads, **Then** only active products display with name, primary image or fallback, price, and availability.
2. **Given** explicit bestsellers exist, **When** the homepage bestseller section loads, **Then** it contains only products marked as bestsellers and never substitutes the first database rows.
3. **Given** a category or bestseller filter has no matches, **When** filtering completes, **Then** a meaningful empty state appears.
4. **Given** catalog loading fails, **When** the error state appears, **Then** the visitor can retry without reloading the entire site.

---

### User Story 2 - Inspect and Configure a Product (Priority: P1)

A visitor opens an active product to see its description, category, images, availability, price, variants, quantity bounds, and custom-order contact action. Variant products require a valid active selection before add-to-cart is available.

**Why this priority**: Product detail provides the information and valid selection needed for a trustworthy purchase decision.

**Independent Test**: Open products with no variants, multiple variants, failed images, inactive variants, and quantity limits; verify the detail information and selection constraints without creating an order.

**Acceptance Scenarios**:

1. **Given** an active product, **When** its detail is opened, **Then** name, price, description, category, images, availability, quantity selector, add-to-cart action, and custom-order contact action are shown.
2. **Given** a product has variants, **When** no valid active variant is selected, **Then** the product cannot be added and the reason is clear.
3. **Given** a configured maximum quantity, **When** a visitor attempts a quantity below 1 or above the maximum, **Then** the selection is rejected or constrained with an explanation.
4. **Given** an image cannot load, **When** its reserved image area resolves, **Then** descriptive alternate text and a visual fallback are available without collapsing the layout.

---

### User Story 3 - Administer Products and Variants (Priority: P2)

An admin lists, creates, and edits products, categories, product variants, availability, bestseller state, quantity maximums, and image relationships using server-confirmed outcomes.

**Why this priority**: The shop team must operate the catalog without editing source code.

**Independent Test**: As an admin, create and update a product with variants and related images, then verify its list fields and active storefront representation; confirm a customer is denied the same actions.

**Acceptance Scenarios**:

1. **Given** an admin opens the product list, **When** data loads, **Then** each result shows name, category, price, active state, bestseller state, availability, and last-updated time.
2. **Given** valid product data, **When** an admin creates or edits it, **Then** all managed fields and variants persist and success appears only after confirmation.
3. **Given** a normal customer directly requests a product administration action, **When** the server evaluates it, **Then** access is denied.
4. **Given** an admin assigns multiple product images, **When** the relationships are saved, **Then** exactly one is primary and the remainder have deterministic display order.

---

### User Story 4 - Retire Products Safely (Priority: P2)

An admin can physically delete a product that has never appeared in an order, but must deactivate a historically referenced product so past order information remains valid.

**Why this priority**: Safe retirement balances catalog maintenance with immutable purchase history.

**Independent Test**: Attempt deletion for one unreferenced and one referenced product and verify physical deletion only for the former and an offered deactivation path for the latter.

**Acceptance Scenarios**:

1. **Given** a product has never been referenced by an order, **When** an admin confirms deletion, **Then** it may be physically deleted.
2. **Given** a product is referenced by an order, **When** an admin requests deletion, **Then** physical deletion is prevented and deactivation is offered.
3. **Given** a product is deactivated, **When** public catalog views are requested, **Then** the product is absent while historical order snapshots remain readable.

---

### User Story 5 - Start with a Believable Demo Catalog (Priority: P3)

A development or demo operator loads six existing Twinkle Heart sample products with corrected categories, useful availability, and coherent catalog relationships.

**Why this priority**: A repeatable, representative catalog makes the MVP demonstrable and tests category and bestseller behavior.

**Independent Test**: Initialize a clean demo data set and verify exactly the six approved sample products appear with corrected categories and can be initialized again without multiplying records.

**Acceptance Scenarios**:

1. **Given** an empty demo catalog, **When** initial sample data is loaded, **Then** the six existing Twinkle Heart sample products exist with corrected product categories.
2. **Given** the sample catalog was already loaded, **When** repeatable initialization runs again, **Then** it does not create unintended duplicate products or categories.

### Edge Cases

- A product becomes inactive or unavailable while its detail is open; subsequent selection or cart handoff must use its current state.
- A category is inactive while products still reference it; public filters exclude it and affected products are not exposed through an invalid public category path.
- A primary image is deleted or unavailable; another explicitly selected primary may replace it, otherwise a visual placeholder is used.
- Two images cannot both be primary for the same product presentation context.
- Duplicate slugs, blank names, negative prices, non-integer VND amounts, and quantity maximums below 1 are rejected.
- A variant with a price override uses that current override for public display; an inactive variant cannot be selected.
- Empty product and admin lists distinguish a successful empty result from a loading or error state.
- Destructive actions require confirmation and a concurrent order reference prevents a deletion that had appeared safe moments earlier.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-STO-001 Homepage**: The homepage MUST contain Twinkle Heart branding, hero content, a primary shop action, an explicit bestseller section, a short brand story, and navigation to shop, FAQ, contact, cart, account, and chatbot. Bestsellers MUST be explicitly marked, not inferred from row position.
- **FR-STO-002 Product listing**: The shop MUST display active products only; filter by category and bestseller state; show name, primary image, price, and availability; and provide loading skeleton, empty result, and retryable error states. Search and advanced sorting are not required.
- **FR-STO-003 Product detail**: Product detail MUST display name, price, description, images, category, active variants, availability, quantity selector, add-to-cart action, and custom-order contact action. A valid variant is mandatory where variants exist, and quantity MUST remain between 1 and the configured per-order maximum.
- **FR-STO-004 Product images**: Product images MUST be admin-managed, retain provider file identity and metadata through the image asset relationship, support one primary and multiple ordered secondary images, provide descriptive alternate text and a visual failure placeholder, and expose only public read-only product imagery. Feature 005 owns provider upload, permissions, retrieval, and deletion behavior.
- **FR-ADM-PROD-001 Product list**: Admin product results MUST show name, category, price, active state, bestseller state, availability, and last-updated time.
- **FR-ADM-PROD-002 Product creation and editing**: Admin MUST be able to manage name, slug, description, category, base price, active state, bestseller state, availability state, maximum quantity per order, image relationships, and variants.
- **FR-ADM-PROD-003 Product variants**: A variant MUST belong to one product and support its own identity, name, optional price override, optional image relationship, active state, and lifecycle timestamps.
- **FR-ADM-PROD-004 Product deletion**: An unreferenced product MAY be physically deleted. A product referenced by any order MUST NOT be physically deleted through product administration and MUST offer deactivation instead.
- **FR-STO-X-001 Category integrity**: Public browsing MUST expose only active categories and coherent active product/category relationships. Admin changes MUST preserve unique category and product identifiers.
- **FR-STO-X-002 Money and history compatibility**: Catalog money MUST be represented as integer VND amounts. Product edits MUST NOT alter snapshots already owned by historical order items.
- **FR-STO-X-003 Corrected seed catalog**: Development and demo initialization MUST provide the six existing Twinkle Heart sample products with corrected categories and MUST be repeatable without unintended duplication.
- **FR-ADM-PROD-X-001 Administration security**: Product, category, variant, and image-relation changes MUST be validated and authorized as admin operations on the server using Feature 001's shared conventions.

### Key Entities *(include if feature involves data)*

- **Product**: A sellable handmade item with name, slug, description, category, integer-VND base price, active and bestseller flags, availability (`AVAILABLE`, `MADE_TO_ORDER`, or `OUT_OF_STOCK`), maximum quantity per order, and lifecycle times.
- **Product Category**: An active or inactive grouping with unique name/slug used for public filtering and administration.
- **Product Variant**: An optional purchasable selection belonging to a product, with name, optional integer-VND price override, optional image relation, active state, and lifecycle times.
- **Product Image**: An ordered relationship connecting a product and optional variant to an Image Asset, including whether it is primary and its display order.
- **Image Asset**: Provider-neutral metadata for an image. Feature 005 owns its storage lifecycle, public/private classification, and access controls.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across catalog tests, 100% of inactive products and inactive variants are excluded from corresponding public selections.
- **SC-002**: Homepage bestseller tests return only explicitly marked active bestsellers, including when the first stored products are not bestsellers.
- **SC-003**: Category and bestseller filters produce correct results, a distinct empty state, and a retry action after failure in 100% of representative scenarios.
- **SC-004**: Every active product detail exposes all required purchase information, and 100% of variant products prevent add-to-cart until a valid active variant is selected.
- **SC-005**: Quantity boundary tests reject values below 1 and above each product's configured maximum with no invalid cart handoff.
- **SC-006**: Physical deletion succeeds for unreferenced products and is prevented for referenced products in 100% of safe-deletion tests.
- **SC-007**: A clean demo initialization produces exactly six approved sample products with corrected categories; a second run creates zero unintended duplicates.
- **SC-008**: Every sampled product image has descriptive alternate text, reserved layout space, and a visible fallback when loading fails.

## Assumptions and Dependencies

- Feature 001 provides authenticated admin identity, authorization guards, shared validation/error conventions, persistent data foundations, and central settings.
- Feature 005 provides the storage service, public product-image upload and access, metadata lifecycle, and provider cleanup. This feature owns only catalog image relationships and presentation requirements.
- Feature 003 consumes product identity, variant identity, current display data, and maximum quantity but owns cart state.
- Feature 004 is the authority for determining whether a product has order references and for preserving order-item snapshots.
- Google Drive is the externally mandated production provider for product images, while local and test adapters may satisfy the same storage contract before credentials are supplied.
- The six sample products refer to the existing Twinkle Heart prototype data approved by the source requirements; their categories are corrected during repeatable demo initialization.

## Traceability

| Normative ID | Source clause or design extension | Story / measurable verification |
|---|---|---|
| `FR-STO-001` | Source 6.1 / catalog design | Story 1 scenario 2; SC-002 |
| `FR-STO-002` | Source 6.1 / catalog design | Story 1 scenarios 1, 3–4; SC-001, SC-003 |
| `FR-STO-003` | Source 6.1 / catalog design | Story 2 scenarios 1–3; SC-004–SC-005 |
| `FR-STO-004` | Source 6.1 / catalog design | Story 2 scenario 4 and Story 3 scenario 4; SC-008 |
| `FR-ADM-PROD-001` | Source 6.8 / catalog admin design | Story 3 scenario 1; Story 3 independent test |
| `FR-ADM-PROD-002` | Source 6.8 / catalog admin design | Story 3 scenarios 2, 4; Story 3 independent test |
| `FR-ADM-PROD-003` | Source 6.8 / catalog admin design | Story 3 scenarios 2, 4; SC-004–SC-005 |
| `FR-ADM-PROD-004` | Source 6.8 / catalog admin design | Story 4 scenarios 1–3; SC-006 |
| `FR-STO-X-001` | Approved design or deterministic extension described by this requirement | Story 1 scenarios 1, 3; SC-001, SC-003 |
| `FR-STO-X-002` | Approved design or deterministic extension described by this requirement | Story 2 scenarios 1–3 and Story 4 scenario 3; SC-004–SC-006 |
| `FR-STO-X-003` | Approved design or deterministic extension described by this requirement | Story 5 scenarios 1–2; SC-007 |
| `FR-ADM-PROD-X-001` | Approved design or deterministic extension described by this requirement | Story 3 scenario 3 and Story 4 scenarios 1–2; SC-006 |

Every normative ID is mapped above; dependencies in Assumptions and Dependencies define cross-spec consumers without transferring ownership.
