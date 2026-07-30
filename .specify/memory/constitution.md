<!--
Sync Impact Report
- Version change: 1.1.0 to 1.2.0
- Amendment rationale: MINOR because this amendment allows one release-wide
  independent review for a serial implementation program while retaining automated
  checks, TDD evidence, and a blocking final release gate.
- Modified principles:
  - Small Owned Changes
  - Development Workflow and Quality Gates
  - Governance
- Added principles: None
- Removed principles: None
- Added sections: None
- Removed sections: None
- Templates requiring updates:
  - .specify/templates/plan-template.md: no update required; Constitution Check is already present
  - .specify/templates/spec-template.md: no update required; requirements and acceptance scenarios are already present
  - .specify/templates/tasks-template.md: no update required; testing and dependency guidance are already present
- Migration and adoption plan:
  - Existing reviewed Wave 0 commits are accepted as the project baseline.
  - Implementation batches retain automated checks but remain open until the final
    release-wide independent review is complete.
  - The release review MUST cover all specifications, security boundaries, UX flows,
    migrations, documentation, and production readiness.
-->
# Twinkle Heart MVP Constitution

## Core Principles

### I. Server Trust Boundary

All browser-supplied prices, roles, ownership claims, totals, file metadata, and state
transitions MUST be treated as untrusted input. Every server entry point MUST validate
its input with Zod and MUST perform authorization on the server before reading or
mutating protected resources. The server MUST derive authoritative prices, totals,
ownership, permitted transitions, and stored file metadata from trusted server-side
sources; client assertions MUST NOT override them.

### II. Domain Isolation

Pages and components MUST depend on domain services rather than provider SDKs or
provider-specific data shapes. Domain services MAY depend on domain types, Zod or
validation schemas, auth or session abstractions, clock or transaction abstractions,
and pure utilities. Persistence and external providers MUST be accessed only through
provider-neutral repository or storage interfaces. Provider adapters MUST implement
those interfaces at the system boundary and MUST NOT leak imports, types,
configuration, or behavior into pages or components. Reviews MUST reject dependency
direction violations.

### III. Test-First Delivery

Every domain rule MUST begin with a failing Vitest unit or integration test that
demonstrates the intended behavior before implementation begins. Acceptable red-phase
evidence MUST be a preserved red and green commit sequence, captured failing command
or CI output, or a reviewer-recorded observation made before implementation.
Contributors MUST then follow a red-green-refactor cycle and retain the test as
regression coverage. Commits MAY be squashed only after the review evidence is retained
in the task or review record. Every feature MUST end with acceptance tests traceable to
its acceptance criteria, and core customer and operator journeys MUST be exercised
with Playwright.

### IV. Migration Safety

All database schema changes MUST use generated Drizzle migrations. Each migration
MUST be reviewed and applied in production rather than replaced by manual schema edits
or direct pushes. The complete ordered migration history MUST apply successfully and
deterministically to a clean database; a later migration is not required to run alone.
Migration files MUST remain immutable after they are shared or applied. Order history
and products referenced by historical records MUST never be destructively removed;
retirement MUST use archival, soft deletion, or another history-preserving approach.
A migration MUST include a verified rollback or forward-recovery procedure before
approval.

### V. Secret Safety

Real secrets MUST NOT enter git history, client bundles, logs, fixtures, examples, or
documentation. Server-only configuration MUST remain server-only, and logs MUST redact
credentials and sensitive tokens. Production startup MUST validate required secrets
and provider configuration and MUST fail fast when either is missing or invalid;
production MUST NOT silently fall back to local, mock, or in-memory adapters.

### VI. Small Owned Changes

Each contributor MUST own a small, explicit set of paths for one defined change and
MUST not edit outside that ownership without reassignment. Shared contracts, schemas,
migrations, configuration, and lockfiles MUST have a named integration owner who
coordinates and merges changes. Overlapping ownership MUST be resolved before work
begins, and handoffs MUST identify changed contracts and verification performed. A
single integration owner MAY implement sequential batches without per-batch
independent review when all batches remain open until one blocking release-wide review.

### VII. Observable Recovery

Loading, empty, error, retry, and submitting states MUST be designed, implemented, and
verified wherever the corresponding operation can occur; these states are part of the
definition of done. Failures MUST provide actionable feedback and a safe recovery path
without duplicate commerce actions. Analytics and telemetry failures MUST be isolated
and MUST never block, alter, or fail core commerce journeys.

## Engineering Constraints

The trust boundary and dependency rules apply to every runtime path, including server
actions, route handlers, background work, uploads, and administrative operations.
Shared schemas and interfaces MUST express domain rules without provider-specific
coupling. Data changes MUST preserve auditability and historical commerce records.
Local development adapters MAY be used only when explicitly configured outside
production and when they honor the same domain interfaces and validation contracts.

Exceptions to a principle MUST be documented before implementation, limited in scope,
assigned an owner and expiry condition, and approved through independent review. No
exception MAY weaken server authorization, secret handling, historical order
integrity, or production fail-fast behavior.

## Development Workflow and Quality Gates

Before a change is merged or the release program is closed, all of the following gates
MUST pass. Implementation batches MAY proceed after their automated checks pass, but
they remain open until the final independent review:

1. Formatting and lint checks complete without errors.
2. Type checking completes without errors.
3. Relevant Vitest unit and integration tests pass, including evidence that new domain
   rules were introduced test-first.
4. Acceptance tests map explicitly to the feature's acceptance criteria, and relevant
   Playwright core-journey tests pass.
5. An independent reviewer verifies the complete integrated release against this
   constitution, all stated requirements, dependency boundaries, security assumptions,
   UX behavior, and migration impact.
6. Documentation, examples, operational guidance, and decision records affected by
   the change are updated in the same wave.

A failed or skipped gate MUST block release closure unless an approved, documented
exception satisfies the exception rules above. The integration owner MUST confirm
acceptance traceability, shared-file coordination, and final verification results
before declaring the implementation complete.

## Governance

This constitution is the highest project-level authority for engineering practice in
Twinkle Heart MVP. Specifications, plans, tasks, reviews, and implementation decisions
MUST comply with it. Every plan and every independent review MUST explicitly verify
applicable principle compliance; reviewers MUST block non-compliant changes or require
a documented exception.

Amendments MUST include a documented rationale, the semantic-version impact, approval
by the project maintainers, and a migration plan whenever behavior or process changes.
Constitution versions follow semantic versioning: MAJOR for incompatible governance or
principle changes, MINOR for new principles or materially expanded obligations, and
PATCH for clarifications that do not change obligations. The amendment MUST update the
version and last-amended date, and all dependent templates and guidance MUST be checked
for consistency before ratification.

Automated compliance checks MUST run at each implementation-batch boundary. One
release-wide independent review and integration-owner confirmation are required before
completion; recurring violations MUST be resolved through corrective work or a formal
amendment rather than accepted by custom.

**Version**: 1.2.0 | **Ratified**: 2026-07-30 | **Last Amended**: 2026-07-30
