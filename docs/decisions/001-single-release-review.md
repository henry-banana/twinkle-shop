# ADR-001: Use one release-wide independent review

## Status

Accepted

## Date

2026-07-30

## Context

Twinkle Heart is being completed by one integration owner in sequential batches. The
original workflow required independent review after every dependency wave. That cadence
repeatedly reviewed shared foundations before the dependent features existed and added
substantial coordination time.

## Decision

Run automated formatting, linting, type checking, relevant tests, and build checks at
each batch boundary. Do not declare a batch complete at that point. After all features
are integrated, run one blocking independent review covering the full requirements,
architecture, security, migrations, local operation, user journeys, and deployment
readiness. Fix its findings and repeat the complete quality gate before release.

## Alternatives Considered

- Review every task: strongest local feedback, but excessive overhead for this serial
  implementation and contrary to the requested delivery cadence.
- Skip review entirely: fastest, but leaves no independent verification of cross-feature
  behavior and security.

## Consequences

- Automated checks remain mandatory throughout implementation.
- Cross-feature issues are reviewed with the full system available.
- The final review can be larger, so implementation batches must retain focused tests
  and clean commits to keep diagnosis manageable.
