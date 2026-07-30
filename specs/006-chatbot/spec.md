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
5. **Given** the normalized query tokens are `phi ship` and an entry keyword is `phí ship`, **When** keyword overlap is scored, **Then** the unaccented token sequences match exactly.
6. **Given** the query contains token `shipping` and an entry keyword is `ship`, **When** keyword overlap is scored, **Then** the keyword does not match as a substring.
7. **Given** a canonical or alternative phrase occurs only inside a larger token, **When** exact-phrase bonus is evaluated, **Then** no bonus is awarded; the bonus applies only to a complete contiguous token sequence with whitespace boundaries.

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
4. **Given** an accepted valid question resolves as `MATCHED` or `FALLBACK`, **When** delivery completes, **Then** exactly one query-record write is attempted with all required fields.
5. **Given** that query-record write fails, **When** the result is delivered, **Then** the approved answer/fallback remains available, a sanitized warning is recorded, and admin data availability is marked degraded rather than complete.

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
- **FR-CHAT-002 Knowledge entry**: Each entry MUST support ID, intent/topic key, canonical question, alternative questions, keywords, approved answer, category, optional related product IDs, integer priority from 0 through 100 (default 0), active state, and creation/update times.
- **FR-CHAT-003 Question normalization**: Matching MUST preserve the original question and derive deterministic accented and unaccented normalized forms using the exact normalization contract below. Canonical questions, alternatives, and keyword tokens MUST use the same contract.
- **FR-CHAT-004 Matching**: Matching MUST use the deterministic scoring contract below and return best approved answer, clamped match score, matched entry ID when applicable, and exact result type `MATCHED` or `FALLBACK`. The externally mandated candidate mechanism is recorded in Assumptions and Dependencies.
- **FR-CHAT-005 Threshold and fallback**: A result is `MATCHED` exactly when its final score is greater than or equal to the authoritative `chatbot_match_threshold` setting, whose default is `0.55`; otherwise the configured fixed fallback is returned. The chatbot MUST NOT combine unrelated answers or generate new claims.
- **FR-CHAT-006 Chat session**: The browser MUST keep the visible conversation during the current browsing session. Permanent transcript storage is not required. For each accepted valid question that reaches `MATCHED` or `FALLBACK`, the chatbot MUST attempt exactly one Chatbot Query record containing session ID, optional user ID, original and normalized question, optional matched entry ID, score, result type, and timestamp. Persistence failure MUST NOT withhold the answer/fallback; it MUST emit only a sanitized operational warning and make resulting analytics incompleteness explicit to admin summaries.
- **FR-CHAT-007 Knowledge administration**: Admin MUST be able to list, search, category/active-state filter, create, edit, activate/deactivate, delete an unused entry, and test a question against the production-equivalent matcher.
- **FR-CHAT-008 Bulk import**: Admin MUST be able to import CSV or JSON with required-field validation, valid/invalid counts, row-level errors, explicit duplicate-intent policy, and no unreported partial import. Preview MUST precede confirmed writes.
- **FR-CHAT-009 Unanswered questions**: Admin analytics MUST provide a bounded frequency-ranked list of fallback questions so approved knowledge can be expanded.
- **FR-CHAT-X-001 Deterministic tie resolution**: Results MUST sort by final score descending, entry priority descending, canonical similarity descending, then immutable entry ID ascending; identical inputs and data MUST produce identical results.
- **FR-CHAT-X-002 Server-side exhaustive matching**: For each accepted question, every active entry—up to 5,000—MUST be scored using database `pg_trgm` similarity values. An implementation MAY optimize candidate processing only when it is provably exact-result-equivalent; no cutoff, shortlist, or approximation may change the winner, score, threshold result, or tie order. The complete knowledge base MUST NOT be sent to public browsers.
- **FR-CHAT-X-003 Failure isolation**: Match/query/analytics failures MUST NOT break the storefront. Matching uses the authoritative `chatbot_timeout_ms` setting, default `3000`; timeout MUST stop thinking, return a retryable technical error rather than fallback, and permit retry.
- **FR-CHAT-X-004 Administration security**: All knowledge changes, imports, and admin tests MUST validate input and verify `ADMIN` server-side. Public query submission MUST receive lightweight abuse protection through Feature 008 integration.
- **FR-CHAT-X-005 Query-data availability**: Admin fallback/analytics views MUST distinguish complete available query data from known degraded/unavailable query persistence and MUST NOT present missing records as verified zero activity.

#### Deterministic Normalization and Scoring Contract

Normalization applies identically to the question, canonical questions, alternatives, and each keyword token:

1. Normalize input to Unicode NFC.
2. Trim leading/trailing whitespace.
3. Apply locale-independent Unicode lowercase mapping, including Vietnamese characters.
4. Collapse every whitespace run to one ASCII space.
5. Replace every character that is not a Unicode letter, Unicode decimal number, or whitespace—equivalent to `[^\p{L}\p{N}\s]`—with a space.
6. Collapse whitespace again and trim. This is the accented normalized form.
7. Derive the unaccented form by applying Unicode NFD, removing all combining marks, mapping `đ` to `d`, then returning to NFC.

Each accented and unaccented normalized form is split on its single spaces into an ordered token sequence and a unique token set. Each configured keyword is normalized into its own accented and unaccented token sequence; duplicate normalized keyword sequences count once in the corresponding unique keyword set. A single-token keyword matches only an equal complete question token, and a multiword keyword matches only an equal contiguous question-token sequence. Keyword matching never uses arbitrary string substrings.

For each active entry, all similarities and components are normalized to `[0,1]` before weighting:

`score = clamp(0.45 × canonical_trigram + 0.25 × best_alternative_trigram + 0.20 × unique_keyword_overlap + exact_phrase_bonus + priority_bonus, 0, 1)`

- `canonical_trigram` is `max(pg_trgm(question_accented, canonical_accented), pg_trgm(question_unaccented, canonical_unaccented))`.
- Each alternative similarity is the same maximum of accented and unaccented `pg_trgm` values; `best_alternative_trigram` is the highest such value, or 0 when none exists.
- `accentedRatio = matched unique accented keyword sequences ÷ max(1, total unique configured accented keyword sequences)` and `unaccentedRatio` is computed identically from unaccented sequences. `unique_keyword_overlap = max(accentedRatio, unaccentedRatio)`. Thus query `phi ship` matches keyword `phí ship` through the unaccented ratio, while keyword `ship` does not match question token `shipping`.
- `exact_phrase_bonus` is `0.05` iff the normalized canonical or any normalized alternative appears as an equal complete contiguous token sequence within the normalized question in either the accented-to-accented pair or unaccented-to-unaccented pair. It is 0 for a string occurring only inside a token and never exceeds 5%.
- `priority_bonus` is `priority ÷ 100 × 0.05` for the allowed 0–100 priority; it never exceeds 5%.
- The final score is clamped to `[0,1]`, compared inclusively with the authoritative threshold, then ordered by the tie-break contract.

### Key Entities *(include if feature involves data)*

- **Chatbot Knowledge**: One approved answer case with unique intent key, canonical and alternative questions, keywords, category, optional related product identities, priority, active state, and lifecycle times.
- **Chatbot Query**: A submitted original and normalized question associated with browsing session, optional user, optional matched knowledge, optional score, exact `MATCHED`/`FALLBACK` result, and time.
- **Match Result**: Deterministic output containing result type, score, approved answer or configured fallback, and matched entry identity only when applicable.
- **Import Preview**: A non-applied validation result describing file format, duplicate policy, valid/invalid rows, row-level errors, and expected created/updated/rejected outcomes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Scores for reference cases equal the specified weighted formula after clamping; scores at `0.55` match under the default threshold, while scores below `0.55` return only the configured fallback.
- **SC-002**: Repeating each case 100 times against unchanged data produces the same result type, entry ID, and score, including ties resolved by score, priority, canonical similarity, then immutable ID.
- **SC-003**: NFC/NFD, uppercase/lowercase, punctuation, repeated-whitespace, `đ`/`d`, and accented/unaccented Vietnamese cases produce the exact specified normalized forms while preserving original text; duplicate normalized keywords never increase overlap.
- **SC-004**: Verification observes zero calls to generative AI/LLM providers and zero generated or combined answer text.
- **SC-005**: With 5,000 active entries and 10 concurrent requests, matching response time is p95 at or below 1 second; no request transfers the full knowledge set, and requests reaching the default 3,000 ms timeout stop thinking and offer retry.
- **SC-006**: Exactly one Chatbot Query write is attempted for every accepted valid `MATCHED` or `FALLBACK` question; persistence failure never suppresses delivery, emits no sensitive warning data, and marks admin query-derived data degraded/unavailable.
- **SC-007**: Mixed-file import preview reports 100% of invalid rows with row-level errors and performs zero writes until confirmation; a failed confirmed import never reports silent partial success.
- **SC-008**: Matcher failure and timeout scenarios stop processing feedback, preserve the question, restore input, and offer retry in 100% of integrated scenarios.
- **SC-009**: Exhaustive scoring and any optimized mode return the identical winning entry, score, threshold result, and tie order for all active-entry sets through 5,000, including a case where the winner would be excluded by an inexact similarity cutoff.
- **SC-010**: Keyword and phrase reference cases produce exact scalar outcomes: `phi ship` matches keyword `phí ship` only through the unaccented ratio; `ship` does not match token `shipping`; and phrase bonus is awarded only for a complete contiguous token sequence.

## Assumptions and Dependencies

- Deterministic PostgreSQL `pg_trgm` plus keyword matching is externally mandated and is a fixed requirement, not an optional implementation detail. Production persistence is Neon PostgreSQL.
- The active knowledge set is expected to range from 1,000 to 5,000 entries. Feature 008 defines admin pagination defaults and a chatbot import limit of 5 MB and 5,000 rows; this feature applies those bounds without changing matching semantics.
- Feature 001 supplies admin/customer identity, authorization, validation/error conventions, and the authoritative fallback, `0.55` default threshold, and `3000` ms default timeout settings.
- Feature 002 supplies optional related product identities and public active-state checks; chatbot results never invent product relationships.
- Feature 007 owns analytics-event persistence and analytics presentation. This feature owns Chatbot Query persistence and provides bounded fallback-frequency data.
- Feature 008 owns integrated thinking/error/timeout accessibility, rate limiting, responsive behavior, and end-to-end recovery verification without changing matching rules.
- No LLM, Gemini, vector database, permanent account chat history, or client-side knowledge dump is permitted.

## Traceability

| Normative ID | Source clause or design extension | Story / measurable verification |
|---|---|---|
| `FR-CHAT-001` | Source 6.7 / deterministic chatbot design | Stories 1–2 scenarios 1–4; SC-004–SC-005 |
| `FR-CHAT-002` | Source 6.7 / deterministic chatbot design | Story 4 scenarios 1–4; SC-001–SC-002 |
| `FR-CHAT-003` | Source 6.7 / deterministic chatbot design | Story 1 scenario 2; SC-003 |
| `FR-CHAT-004` | Source 6.7 / deterministic chatbot design | Story 1 scenarios 1–3; SC-001–SC-003, SC-009 |
| `FR-CHAT-005` | Source 6.7 / deterministic chatbot design | Story 2 scenarios 1–3; SC-001 |
| `FR-CHAT-006` | Source 6.7 / deterministic chatbot design | Story 3 scenarios 1–5; SC-006, SC-008 |
| `FR-CHAT-007` | Source 6.7 / deterministic chatbot design | Story 4 scenarios 1–5; Story 4 independent test |
| `FR-CHAT-008` | Source 6.7 / deterministic chatbot design | Story 5 scenarios 1–4; SC-007 |
| `FR-CHAT-009` | Source 6.7 / deterministic chatbot design | Story 6 scenarios 1–2; SC-006 |
| `FR-CHAT-X-001` | Approved design or deterministic extension described by this requirement | Story 1 scenario 3 and equal-score edge case; SC-002 |
| `FR-CHAT-X-002` | Approved design or deterministic extension described by this requirement | Story 1 independent test and 5,000-entry edge case; SC-005, SC-009 |
| `FR-CHAT-X-003` | Approved design or deterministic extension described by this requirement | Story 3 scenario 3 and timeout edge case; SC-005, SC-008 |
| `FR-CHAT-X-004` | Approved design or deterministic extension described by this requirement | Story 4 scenario 5 and Story 5 scenarios 1–4; SC-007 |
| `FR-CHAT-X-005` | Approved design or deterministic extension described by this requirement | Story 3 scenarios 4–5 and Story 6 scenarios 1–2; SC-006 |

Every normative ID is mapped above; dependencies in Assumptions and Dependencies define cross-spec consumers without transferring ownership.
