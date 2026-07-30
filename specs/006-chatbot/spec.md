# Feature Specification: Chatbot Knowledge and Matching

**Feature Branch**: `006-chatbot`

**Created**: 2026-07-30

**Status**: Draft

**Input**: Deterministic Vietnamese chatbot retrieval, approved answers/fallback, current-session conversation, query logging, and admin knowledge management/import.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Receive an Approved Answer (Priority: P1)

A visitor or customer asks a question in Vietnamese. The system preserves the original text, normalizes accented and unaccented forms, deterministically scores active approved knowledge, and returns the best stored answer only when it meets the configured threshold.

**Why this priority**: Reliable approved-answer retrieval is the chatbot's primary customer value and avoids invented shop claims.

**Independent Test**: Seed representative approved entries, submit exact, paraphrased, accented, unaccented, punctuation-heavy, and whitespace-variant questions, and verify deterministic answer, score, entry ID, result type, and query record.

**Acceptance Scenarios**:

1. **Given** a user asks a question with a score above the match threshold, **When** matching completes, **Then** the configured approved answer is returned and the matched knowledge ID is logged.
2. **Given** equivalent Vietnamese questions with and without diacritics, **When** each is matched, **Then** normalization supports comparable candidate discovery while preserving each original question.
3. **Given** the same active knowledge, threshold, and question, **When** matching repeats, **Then** the same result type, best entry, and score are returned.
4. **Given** a matched entry defines related products, **When** the answer is displayed, **Then** only those defined related products may be offered.

---

### User Story 2 - Get a Clear Fallback Without Invention (Priority: P1)

When no approved entry reaches the configured threshold, the user receives the one configured fallback and contact action, while the original question is recorded as a fallback for future knowledge improvement.

**Why this priority**: Honest fallback protects trust and produces the feedback needed to expand coverage.

**Independent Test**: Ask unrelated and low-score questions, verify `FALLBACK`, fixed configured text, no matched entry, no combined/generated claims, and a query record suitable for frequency summaries.

**Acceptance Scenarios**:

1. **Given** no result reaches the threshold, **When** matching completes, **Then** the fixed fallback is returned and the original question is logged as a fallback.
2. **Given** multiple individually weak entries, **When** none meets the threshold, **Then** the chatbot does not combine their answers or invent a response.
3. **Given** fallback is shown, **When** the user needs more help, **Then** a direct Instagram/contact action is available and the UI does not imply confidence.

---

### User Story 3 - Continue a Current Browsing-Session Conversation (Priority: P2)

The browser keeps visible messages for the current browsing session, immediately shows accepted user messages, provides genuine processing feedback, and remains usable after matched, fallback, failure, or timeout outcomes.

**Why this priority**: Session continuity and recovery make the matcher understandable and usable without requiring permanent chat-history storage.

**Independent Test**: Ask multiple questions during one session, reload according to current-session policy, simulate failure/timeout and retry, and verify visible continuity and independent query logging without a permanent account transcript.

**Acceptance Scenarios**:

1. **Given** a user submits a question, **When** it is accepted for processing, **Then** the customer message appears immediately and remains visible during the result.
2. **Given** several questions in one browsing session, **When** the chat is reopened during that session, **Then** the visible conversation remains available.
3. **Given** the matcher fails or times out, **When** processing ends, **Then** the question stays visible, a retryable error appears, and input becomes usable; an unrelated fallback is not substituted.
4. **Given** a question is submitted, **When** its query record is persisted, **Then** it includes session identity, optional user identity, original question, optional matched entry, score, result type, and timestamp.

---

### User Story 4 - Administer and Test Knowledge (Priority: P2)

An admin lists, searches, filters, creates, edits, activates/deactivates, safely deletes unused knowledge, and tests a question against the same matcher customers use.

**Why this priority**: Shop staff must maintain approved answers without changing source code.

**Independent Test**: As admin, exercise every management operation and matcher test, verify inactive entries are excluded, and verify a customer is denied direct administration.

**Acceptance Scenarios**:

1. **Given** knowledge entries exist, **When** an admin lists them, **Then** search and category/active-state filters return bounded results.
2. **Given** a valid entry, **When** an admin creates or edits it, **Then** all knowledge fields persist and matching uses the server-confirmed active version.
3. **Given** an entry is inactive, **When** a public question would otherwise match it, **Then** the entry is not returned.
4. **Given** an admin tests a question, **When** matching completes, **Then** the same normalization, scoring, threshold, answer/fallback, and result fields used publicly are shown without writing an invented answer.
5. **Given** a customer requests knowledge administration directly, **When** authorization is evaluated, **Then** access is denied.

---

### User Story 5 - Validate and Import Knowledge in Bulk (Priority: P3)

An admin uploads CSV or JSON, sees a complete validation preview with valid/invalid counts and row-level errors, then explicitly imports according to a reported duplicate policy without silent partial success.

**Why this priority**: Bulk import makes a 1,000–5,000-entry approved data set practical while preserving quality and auditability.

**Independent Test**: Preview and confirm mixed valid/invalid files, duplicate intent keys, and a forced transaction failure; verify counts, row errors, explicit policy, and all-or-reported behavior.

**Acceptance Scenarios**:

1. **Given** CSV or JSON contains invalid rows, **When** preview validation completes, **Then** valid and invalid counts plus row-level errors are shown before any confirmed import.
2. **Given** duplicate intent keys, **When** preview completes, **Then** the chosen duplicate policy and affected rows are reported.
3. **Given** an admin confirms a valid preview, **When** import succeeds, **Then** created, updated, and rejected counts are explicit.
4. **Given** confirmed import fails during persistence, **When** the result is returned, **Then** no silent partial import is reported and retry guidance is available.

---

### User Story 6 - Find Frequent Fallback Questions (Priority: P3)

An admin requests a bounded list of frequently unanswered normalized questions to decide which approved entries to add next.

**Why this priority**: Fallback frequency turns real use into a controlled knowledge-maintenance loop.

**Independent Test**: Record repeated fallback queries with spelling/diacritic variants, request a bounded summary, and verify counts, original examples, and exclusion of matched queries.

**Acceptance Scenarios**:

1. **Given** fallback query records exist, **When** frequent fallbacks are requested, **Then** a bounded, frequency-ranked list is returned for knowledge maintenance.
2. **Given** matched and fallback queries share terms, **When** the summary is computed, **Then** only fallback results contribute to unanswered frequency.

### Edge Cases

- Blank, punctuation-only, excessively long, or malformed questions are rejected with actionable validation rather than matched.
- Equal scores are resolved deterministically using defined priority and a stable final tie-break, so repeated queries do not fluctuate.
- Inactive entries and inactive related products are not offered in customer results.
- Alternative questions or keywords contain duplicates, mixed diacritics, or repeated whitespace; normalization prevents accidental score inflation.
- No active knowledge exists; a valid question returns configured fallback and is logged.
- Query logging or analytics fails after a result is available; the chatbot result remains usable and the failure is isolated.
- A request exceeds the configured timeout; processing stops from the user's perspective, presents service error, and permits retry without substituting fallback.
- Import files are empty, malformed, too large for configured administration bounds, or contain duplicate keys within the same file; preview reports the problem without unreported writes.
- Knowledge reaches 5,000 active entries; management and matching remain bounded and do not ship the full set to the browser.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-CHAT-001 Chatbot nature**: The chatbot MUST be retrieval and matching only, MUST NOT call an LLM, Gemini, or any generative model, MUST NOT invent answers, and MUST support up to 5,000 approved question-answer cases.
- **FR-CHAT-002 Knowledge entry**: Each entry MUST support ID, intent/topic key, canonical question, alternative questions, keywords, approved answer, category, optional related product IDs, priority, active state, and creation/update times.
- **FR-CHAT-003 Question normalization**: Matching MUST trim whitespace, lowercase, normalize repeated whitespace, remove irrelevant punctuation, and compare forms with and without Vietnamese diacritics while preserving the original question for display and permitted analytics.
- **FR-CHAT-004 Matching**: Matching MUST deterministically combine canonical-question similarity, alternative-question similarity, keyword overlap, exact-phrase bonus, and entry priority. Results MUST include best approved answer, match score, matched entry ID when applicable, and exact result type `MATCHED` or `FALLBACK`. The externally mandated matching mechanism is recorded in Assumptions and Dependencies.
- **FR-CHAT-005 Threshold and fallback**: A best score below the configured threshold MUST return the configured fixed fallback. The chatbot MUST NOT combine unrelated answers or generate new claims.
- **FR-CHAT-006 Chat session**: The browser MUST keep the visible conversation during the current browsing session. Permanent transcript storage is not required. Each submitted question SHOULD create a Chatbot Query with session ID, optional user ID, original question, optional matched entry ID, score, result type, and timestamp.
- **FR-CHAT-007 Knowledge administration**: Admin MUST be able to list, search, category/active-state filter, create, edit, activate/deactivate, delete an unused entry, and test a question against the production-equivalent matcher.
- **FR-CHAT-008 Bulk import**: Admin MUST be able to import CSV or JSON with required-field validation, valid/invalid counts, row-level errors, explicit duplicate-intent policy, and no unreported partial import. Preview MUST precede confirmed writes.
- **FR-CHAT-009 Unanswered questions**: Admin analytics MUST provide a bounded frequency-ranked list of fallback questions so approved knowledge can be expanded.
- **BOT-001 Deterministic tie resolution**: Equal aggregate scores MUST be resolved by entry priority and a stable final tie-break; identical inputs and data MUST produce identical results.
- **BOT-002 Server-side bounded matching**: Matching and knowledge pagination MUST occur on trusted server/database behavior and MUST NOT send the complete 1,000–5,000-entry knowledge base to public browsers.
- **BOT-003 Failure isolation**: Match/query/analytics failures MUST NOT break the storefront. An actual matcher failure or timeout MUST be distinguishable from `FALLBACK`, keep the user question, and allow retry.
- **BOT-004 Administration security**: All knowledge changes, imports, and admin tests MUST validate input and verify `ADMIN` server-side. Public query submission MUST receive lightweight abuse protection through Feature 008 integration.

### Key Entities *(include if feature involves data)*

- **Chatbot Knowledge**: One approved answer case with unique intent key, canonical and alternative questions, keywords, category, optional related product identities, priority, active state, and lifecycle times.
- **Chatbot Query**: A submitted original and normalized question associated with browsing session, optional user, optional matched knowledge, optional score, exact `MATCHED`/`FALLBACK` result, and time.
- **Match Result**: Deterministic output containing result type, score, approved answer or configured fallback, and matched entry identity only when applicable.
- **Import Preview**: A non-applied validation result describing file format, duplicate policy, valid/invalid rows, row-level errors, and expected created/updated/rejected outcomes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Approved above-threshold fixtures return the expected stored answer and entry ID; below-threshold fixtures return only the configured fallback in 100% of matcher tests.
- **SC-002**: Repeating each fixture 100 times against unchanged data produces the same result type, entry ID, and score every time.
- **SC-003**: Accented/unaccented, case, punctuation, and repeated-whitespace variants of representative Vietnamese questions reach the intended comparable candidate set while preserving original text.
- **SC-004**: Static and runtime integration checks observe zero calls to generative AI/LLM providers and zero generated or combined answer text.
- **SC-005**: Matching remains responsive under the agreed service timeout with 1,000, 3,000, and 5,000 active entries in representative test data, without transferring the full knowledge set to the browser.
- **SC-006**: Every submitted valid question creates a complete query record when persistence is available; fallback summaries exclude matched records and return a bounded ranked result.
- **SC-007**: Mixed-file import preview reports 100% of invalid rows with row-level errors and performs zero writes until confirmation; a failed confirmed import never reports silent partial success.
- **SC-008**: Matcher failure and timeout scenarios stop processing feedback, preserve the question, restore input, and offer retry in 100% of integration tests.

## Assumptions and Dependencies

- Deterministic PostgreSQL `pg_trgm` plus keyword matching is externally mandated and is a fixed requirement, not an optional implementation detail. Production persistence is Neon PostgreSQL.
- The active knowledge set is expected to range from 1,000 to 5,000 entries; administration and summaries use pagination or bounded queries.
- Feature 001 supplies admin/customer identity, authorization, validation/error conventions, central threshold/fallback settings, and persistent foundations.
- Feature 002 supplies optional related product identities and public active-state checks; chatbot results never invent product relationships.
- Feature 007 owns analytics-event persistence and analytics presentation. This feature owns Chatbot Query persistence and provides bounded fallback-frequency data.
- Feature 008 owns integrated thinking/error/timeout accessibility, rate limiting, responsive behavior, and end-to-end recovery verification without changing matching rules.
- No LLM, Gemini, vector database, permanent account chat history, or client-side knowledge dump is permitted.

## Traceability

| Source IDs covered | Ownership | Dependencies |
|---|---|---|
| `FR-CHAT-001`–`FR-CHAT-009`; data sections 8.10–8.11; chatbot acceptance 12.5; `NFR-003` domain capacity allocation | This spec solely owns knowledge/query data, Vietnamese normalization, deterministic `pg_trgm`+keyword scoring, threshold and approved answer/fallback, current-session conversation semantics, admin CRUD/test/import, and fallback-frequency input. | Feature 001 provides identity/settings. Feature 002 provides related products. Feature 007 consumes analytics events. Feature 008 verifies async/accessibility/abuse integration. |
