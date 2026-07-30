# Feature Specification: Google Drive Image Storage

**Feature Branch**: `005-drive-storage`

**Created**: 2026-07-30

**Status**: Draft

**Input**: Provider-neutral image storage with Google Drive production delivery, public product images, private transfer proofs, validation, metadata, authorization, cleanup, local testing, and setup readiness.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Store a Public Product Image (Priority: P1)

An authorized admin uploads a valid product image. The image is stored in the public product category, receives read-only storefront access, persists complete metadata, and can be related to products by Feature 002.

**Why this priority**: Product imagery is essential to the storefront and establishes the provider abstraction without exposing admin credentials.

**Independent Test**: With a storage contract implementation, upload a permitted file as admin, verify category, metadata, public read-only retrieval, and denial for a customer attempting the same administration action.

**Acceptance Scenarios**:

1. **Given** an admin selects a valid product image, **When** storage and metadata persistence succeed, **Then** a public `PRODUCT` Image Asset is returned with provider file identity and all required metadata.
2. **Given** the public asset is requested by the storefront, **When** access succeeds, **Then** it is read-only and no storage credential is exposed.
3. **Given** a customer requests product-image upload directly, **When** authorization is evaluated, **Then** access is denied.
4. **Given** provider upload succeeds but metadata persistence fails, **When** compensation runs, **Then** deletion is attempted and no false success is returned.

---

### User Story 2 - Upload a Private Payment Proof (Priority: P1)

A signed-in customer stores a valid proof in the private proof category and receives an internal temporary asset reference only after provider and metadata persistence complete. Checkout presentation and submission locking are owned by Features 003 and 008.

**Why this priority**: Bank-transfer checkout depends on secure private proof storage and honest completion.

**Independent Test**: Submit allowed, invalid, oversized, empty, slow, and provider-failing files as a customer and verify private classification, readiness, complete metadata, internal references, and specific storage outcomes independently of order creation or upload UI.

**Acceptance Scenarios**:

1. **Given** a valid proof file and signed-in uploader, **When** provider and metadata persistence succeed, **Then** a private temporary `PAYMENT_PROOF` asset with internal identity and complete metadata is returned for later order linking.
2. **Given** a disallowed, empty, or oversized file, **When** trusted validation runs, **Then** no provider object or image record is created and a specific validation outcome is returned.
3. **Given** provider or metadata persistence fails, **When** storage ends, **Then** no ready asset reference is returned and compensating cleanup is attempted when required.
4. **Given** provider transfer completes but metadata persistence is unfinished, **When** readiness is queried, **Then** the asset remains not ready until valid provider identity and metadata exist.

---

### User Story 3 - Retrieve Proof Only When Authorized (Priority: P1)

An admin privately reviews order-linked payment proof through an authorized server-mediated retrieval. A customer cannot retrieve another customer's or arbitrary proof by changing an identifier, and no proof has permanent public-link access.

**Why this priority**: Payment proofs are sensitive and public access would violate the core security boundary.

**Independent Test**: Request a private proof as admin, owner customer where no customer retrieval is required, another customer, visitor, and with a guessed identifier; verify only the authorized admin review succeeds and no public URL exists.

**Acceptance Scenarios**:

1. **Given** an admin requests an order-linked proof, **When** role and relationship checks pass, **Then** only the required content or a short-lived authorized representation is returned.
2. **Given** a customer, visitor, or unauthorized identifier change, **When** private proof is requested, **Then** no proof content or provider location is exposed.
3. **Given** provider permissions are inspected, **When** the asset category is `PAYMENT_PROOF`, **Then** no “anyone with link” access exists.

---

### User Story 4 - Remove and Clean Up Images Safely (Priority: P2)

An admin removes a product image relationship before provider deletion is attempted; a customer removes an unlinked temporary proof; linked order proofs remain protected. Cleanup failures are logged safely without breaking the initiating screen.

**Why this priority**: Controlled cleanup prevents broken relationships and storage leaks while preserving order evidence.

**Independent Test**: Delete an unreferenced product image, simulate provider deletion failure, remove a temporary proof, and attempt removal of an order-linked proof, verifying state and sanitized cleanup reporting.

**Acceptance Scenarios**:

1. **Given** an admin deletes a product image, **When** the relationship is safely updated, **Then** provider-file deletion is attempted afterward.
2. **Given** provider deletion fails after relationship removal, **When** the operation completes, **Then** the admin screen remains usable and the cleanup failure is logged without credentials or raw file content.
3. **Given** a customer owns an unlinked temporary proof, **When** removal succeeds, **Then** both provider file and temporary metadata are removed.
4. **Given** a proof is linked to an order as either the active or a superseded revision, **When** ordinary removal or cleanup is requested, **Then** deletion is denied for at least the order lifetime.
5. **Given** replacement linking fails or loses a concurrent race, **When** the new asset remains unlinked, **Then** it remains a temporary cleanup candidate while the previously linked revision remains protected.

---

### User Story 5 - Validate Storage Readiness Across Environments (Priority: P2)

Developers and automated tests use storage implementations that honor the same behavior without live provider credentials; production-selected Google Drive storage validates credentials and separate folder readiness before serving uploads.

**Why this priority**: The MVP must be testable locally yet never silently replace production storage with local files.

**Independent Test**: Select each supported storage provider in its permitted environment and verify equivalent upload, retrieval policy, validation, metadata, and cleanup outcomes, then evaluate production readiness with complete and missing Google credentials/folders.

**Acceptance Scenarios**:

1. **Given** a local or automated-test environment, **When** the configured non-production adapter is selected, **Then** upload, retrieval policy, validation, metadata, and cleanup contract scenarios can run without Google credentials.
2. **Given** production selects Google Drive with missing credentials or folder identifiers, **When** readiness is checked, **Then** startup fails explicitly and does not use local storage.
3. **Given** both Drive folder identifiers are configured, **When** readiness checks run, **Then** product and proof categories are verified as separate destinations.

### Edge Cases

- A file is missing, empty, exactly 4 MB, or one byte over 4 MB; exactly-at-limit is allowed and over-limit is rejected under the default configuration.
- A filename extension suggests an image but MIME type is disallowed; trusted validation rejects it.
- Original filenames contain traversal text, Unicode, duplicates, or unsafe characters; they remain metadata only and never become trusted storage paths.
- Provider upload times out or returns success without a usable file ID; the operation remains failed/not ready.
- Duplicate requests for the same temporary upload do not create unbounded orphan assets.
- Database persistence fails after upload; compensating deletion is attempted and any failure is recorded for later cleanup.
- Provider deletion reports missing file; metadata and relationship outcomes remain consistent and the action is idempotent where safe.
- A public product asset is accidentally configured private or a proof asset public; readiness/access checks detect the category-policy mismatch.
- Private retrieval is interrupted; no reusable provider credential or permanent public URL reaches the browser.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-IMG-001 Storage categories**: The system MUST distinguish public product images from private payment-proof images and store them in separate production storage locations. The externally mandated production provider and folder constraint are recorded in Assumptions and Dependencies.
- **FR-IMG-002 Upload validation**: Before provider upload, the server MUST verify a file exists, is non-empty, uses JPG/JPEG/PNG/WebP MIME type, and does not exceed the configured limit. The default maximum is exactly 4 MB per image and MUST be centrally configured.
- **FR-IMG-003 File metadata**: Every stored file MUST retain internal image record ID, provider file ID, original filename, stored filename, MIME type, byte size, storage category, public/private flag, uploader user ID, and creation timestamp.
- **FR-IMG-004 Private image access**: Payment proofs MUST NOT use public “anyone with link” permission. Retrieval MUST verify `ADMIN` server-side and mediate provider access so the browser receives only required content or a short-lived authorized representation. Identifier changes MUST NOT let a customer retrieve another customer's proof.
- **FR-IMG-005 Upload failure recovery**: A failed storage operation MUST return a predictable specific failure, MUST NOT return a ready asset, and MUST attempt compensating cleanup when a provider object was created without valid metadata. Features 003 and 008 own selected-file presentation, checkout preservation, and retry controls.
- **FR-IMG-006 Image deletion**: Product-image removal MUST safely update the database relationship before provider deletion; provider cleanup failure MUST be logged without breaking administration. Order-linked payment proofs MUST NOT be deletable through normal admin actions.
- **SEC-006 File upload safety**: The system MUST reject disallowed MIME types and oversized files. Original filenames MUST NOT be used directly as trusted storage paths.
- **FR-IMG-X-001 Provider abstraction**: Product, checkout, and order behavior MUST depend on provider-neutral storage capabilities for public upload, private upload, deletion, and authorized private retrieval; provider-specific credentials and behavior MUST remain isolated.
- **FR-IMG-X-002 Public image policy**: Public product images MUST be available read-only for storefront delivery and MUST expose no write permission or provider credential.
- **FR-IMG-X-003 Proof ownership and lifecycle**: Temporary proofs MUST be associated with their uploader, may be linked to at most one authorized order, and may be removed while unlinked by an authorized actor. Any asset linked as an active or superseded Payment Proof Revision MUST remain protected from ordinary deletion and retained for at least the lifetime of its order; only unlinked temporary assets are cleanup candidates.
- **FR-IMG-X-004 Compensating cleanup**: If provider persistence succeeds but metadata/link persistence fails, the system MUST attempt provider deletion; an unsuccessful compensation MUST be recorded in sanitized form for bounded later cleanup.
- **FR-IMG-X-005 Environment adapters**: Local development and automated tests MUST have configurable adapters/fakes satisfying the same observable storage contract. Production or externally integrated preview environments MUST NOT silently fall back when Google Drive readiness fails.
- **FR-IMG-X-006 Setup readiness**: Readiness MUST validate required Google authorization values, separate product/proof folder identifiers, and selected adapter policy without displaying credentials. Setup guidance MUST enable credential creation, placement, validation, rotation, and revocation.

### Key Entities *(include if feature involves data)*

- **Image Asset**: Provider-neutral record with internal ID, provider file ID, original/stored names, MIME type, byte size, asset type (`PRODUCT` or `PAYMENT_PROOF`), visibility, uploader, and creation time.
- **Product Image**: Catalog-owned ordered relationship from a product or optional variant to an Image Asset, with primary status. Feature 002 owns this relationship.
- **Storage Category**: Policy that determines public/private access, production destination, authorized operations, and retention rules.
- **Cleanup Record**: Sanitized operational fact that a provider deletion remains pending after an otherwise safe relationship or metadata outcome; it contains no secret or raw image content.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of accepted uploads are non-empty JPG/JPEG/PNG/WebP files at or below the configured default 4 MB limit; all disallowed or oversized fixtures are rejected before provider upload.
- **SC-002**: Every successfully stored asset contains all ten required metadata fields and a category-consistent visibility flag.
- **SC-003**: Public product image fixtures are readable without write access; private proof fixtures have zero permanent public-link permissions.
- **SC-004**: Admin proof retrieval succeeds for authorized fixtures, while visitor/customer/guessed-ID attempts return zero proof bytes and zero provider locations.
- **SC-005**: Provider-success/metadata-failure tests attempt compensating deletion in 100% of cases and never report upload success.
- **SC-006**: Deletion is denied for 100% of active and superseded order-linked proof revisions throughout the order lifetime; authorized unlinked temporary-proof removal deletes both metadata and provider object where available.
- **SC-007**: Every supported storage provider satisfies the same observable upload, visibility, authorized retrieval, metadata, deletion, and cleanup outcomes, so changing the selected provider requires zero changes to catalog, checkout, or order behavior.
- **SC-008**: Production readiness with any required Google value missing fails before uploads are served, with zero fallback to local storage and zero secret values in diagnostics.

## Assumptions and Dependencies

- Google Drive through the Google Drive API is the externally mandated production provider. OAuth credentials/refresh token and separate product/proof folder IDs are protected environment values.
- Local development may use a gitignored local adapter and automated tests may use an in-memory fake; both are non-production choices and honor the same behavior contract.
- Feature 001 provides authenticated user/admin identity, shared server authorization, validation/error conventions, secret management, and environment readiness foundation.
- Feature 002 owns product and Product Image relationships; this feature owns public image storage and cleanup only.
- Feature 003 owns upload presentation and checkout-state preservation; this feature exposes upload readiness, retry/removal outcomes, and internal temporary asset identity.
- Feature 004 verifies proof ownership/category/readiness when linking, protects linked proofs, and requests admin retrieval for order review.
- Feature 008 verifies the full upload state machine, accessible feedback, security, and production setup/deploy integration.

## Traceability

| Normative ID | Source clause or design extension | Story / measurable verification |
|---|---|---|
| `FR-IMG-001` | Source 6.6 / storage design | Stories 1–2 scenario 1 and Story 3 scenario 3; SC-002–SC-003 |
| `FR-IMG-002` | Source 6.6 / storage design | Story 2 scenario 2 and file-size edge case; SC-001 |
| `FR-IMG-003` | Source 6.6 / storage design | Story 1 scenario 1 and Story 2 scenario 1; SC-002 |
| `FR-IMG-004` | Source 6.6 / storage design | Story 3 scenarios 1–3; SC-003–SC-004 |
| `FR-IMG-005` | Source 6.6 / storage design | Story 2 scenarios 3–4; SC-005 |
| `FR-IMG-006` | Source 6.6 / storage design | Story 4 scenarios 1–5; SC-006 |
| `SEC-006` | Source security section 10 | Story 2 scenario 2 and filename edge case; SC-001 |
| `FR-IMG-X-001` | Approved design or deterministic extension described by this requirement | Story 5 scenarios 1–3; SC-007–SC-008 |
| `FR-IMG-X-002` | Approved design or deterministic extension described by this requirement | Story 1 scenario 2; SC-003 |
| `FR-IMG-X-003` | Approved design or deterministic extension described by this requirement | Story 4 scenarios 3–5; SC-006 |
| `FR-IMG-X-004` | Approved design or deterministic extension described by this requirement | Story 1 scenario 4 and Story 2 scenario 3; SC-005 |
| `FR-IMG-X-005` | Approved design or deterministic extension described by this requirement | Story 5 scenarios 1–2; SC-007–SC-008 |
| `FR-IMG-X-006` | Approved design or deterministic extension described by this requirement | Story 5 scenarios 2–3; SC-008 |

Every normative ID is mapped above; dependencies in Assumptions and Dependencies define cross-spec consumers without transferring ownership.
