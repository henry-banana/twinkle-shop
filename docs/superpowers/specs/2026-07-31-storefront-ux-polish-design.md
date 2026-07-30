# Twinkle Heart Storefront UX Polish — Design

**Status:** Approved for implementation planning

**Date:** 2026-07-31

**Scope:** Storefront feedback, Vietnamese typography, homepage FAQ/contact clarity, and chatbot onboarding

## 1. Context

Production UI review found four usability gaps:

1. Adding an item to the cart succeeds but gives no visible confirmation.
2. Large serif headings use the operating system's default serif stack, which renders Vietnamese text inconsistently on Windows.
3. FAQ and contact anchors work, but their homepage sections are too easy to miss and do not give customers enough information or a strong next action.
4. Neon contains four active chatbot knowledge entries, but a greeting such as `hi` falls through to the generic fallback and makes the chatbot look empty.

The changes must keep FAQ and contact on the homepage, preserve the current Twinkle Heart palette, and retain deterministic chatbot answers. This work does not create separate FAQ/contact pages or introduce generative AI.

## 2. Goals and non-goals

### 2.1 Goals

- Make every successful add-to-cart action immediately understandable.
- Render Vietnamese headings consistently across supported browsers and Windows.
- Present FAQ and contact as clear customer-information sections on the homepage.
- Give first-time chatbot users an obvious successful interaction and useful starter questions.
- Preserve keyboard access, screen-reader announcements, reduced-motion behavior, and responsive layouts.

### 2.2 Non-goals

- No cart synchronization across devices.
- No separate FAQ or contact route.
- No contact channels beyond the shop's existing Instagram link.
- No open-ended AI chatbot, external LLM, or invented answer.
- No redesign of admin pages, checkout, product cards, or the overall brand.

## 3. Approved approach

Use a focused production-polish pass rather than a minimal text-only patch or a larger information-architecture rewrite.

| Area | Decision |
|---|---|
| Cart feedback | Accessible inline confirmation plus temporary confirmed button state and a cart quantity badge in the header |
| Typography | Use a bundled `next/font` serif family with Vietnamese glyph coverage for headings; retain Geist for body text |
| FAQ | Keep on the homepage and expand to four to six concise accordion items |
| Contact | Keep on the homepage as a visually distinct CTA with a direct Instagram action |
| Chatbot greeting | Add a deterministic greeting knowledge entry for common Vietnamese and English greetings |
| Chatbot onboarding | Show suggested-question chips that submit approved starter questions |

## 4. Interaction design

### 4.1 Add-to-cart feedback

After a valid add action:

- The cart state updates using the existing cart context.
- The button temporarily displays `Đã thêm ✓` and remains usable after the confirmation interval.
- A nearby `role="status"` region announces `Đã thêm <product> – <variant> vào giỏ.` without moving focus.
- The header's `Giỏ hàng` link displays a badge containing the total item quantity, not merely the number of distinct lines.
- Repeated clicks update both the cart quantity and announcement accurately.

The confirmation must not use a blocking modal and must remain understandable without color or animation.

### 4.2 Vietnamese typography

Body copy remains Geist. All existing `font-serif` headings use one self-hosted font emitted by `next/font`, configured with Vietnamese coverage and exposed through the Tailwind `--font-serif` token. The change must avoid runtime requests to Google Fonts and must not cause a layout overflow at 320 px.

### 4.3 Homepage FAQ

The FAQ section remains after the product/story content and must be recognizable without relying on the navigation anchor. It includes concise answers for:

- products made to order;
- pickup and delivery;
- COD and bank transfer;
- payment-proof upload;
- expected handmade preparation time, using non-committal wording when no exact setting exists;
- how to request a custom color or design.

Each item uses native `details`/`summary`, visible focus styling, and sufficient spacing. `scroll-margin-top` keeps the sticky header from covering the section when navigating to `/#faq`.

### 4.4 Homepage contact

The contact section contains a clear heading, one short explanation, and a visible `Nhắn qua Instagram` link using the existing configured Instagram destination. The section explains that custom color, size, and completion-time discussions occur on Instagram. `scroll-margin-top` also applies to `/#contact`.

### 4.5 Chatbot onboarding

The seed gains one idempotent greeting intent with alternatives including `hi`, `hello`, `xin chào`, and `chào shop`. Its approved answer welcomes the customer and suggests supported topics without claiming human or AI capabilities.

When the chat opens with no conversation, suggested-question chips display approved questions such as:

- `Phí giao hàng là bao nhiêu?`
- `Shop hỗ trợ thanh toán thế nào?`
- `Shop có nhận làm theo yêu cầu không?`

Selecting a chip submits it through the existing API and persistence path. Unknown questions still return the configured fallback response.

## 5. Data flow and compatibility

- The greeting entry is added through `seedChatbot`; its stable `intentKey` keeps repeated seeds idempotent.
- Existing Neon knowledge, admin edits, matching thresholds, query logs, and analytics remain unchanged.
- Suggested questions are presentation constants and do not bypass `ChatbotMatcher`.
- Existing carts in local storage remain valid; the badge derives from the hydrated cart state.
- No database migration or new environment variable is required.

## 6. Error and accessibility behavior

- Cart confirmation is announced through a polite live region and never steals focus.
- The cart badge has an accessible label that communicates quantity.
- Suggested chatbot questions are real buttons, keyboard reachable, and disabled while a request is pending.
- FAQ summaries have visible focus indicators and retain native expand/collapse semantics.
- Contact remains usable if decorative styles or animations are unavailable.
- Reduced-motion users receive immediate state changes without attention-seeking animation.

## 7. Testing strategy

### Unit and integration

- Cart UI test: successful add shows the correct confirmation and updates repeated quantities.
- Header test: cart badge displays the hydrated total quantity.
- Chatbot matcher/seed test: greeting variants match the greeting entry and repeated seed remains idempotent.
- Chat widget test: suggested question submits through the normal request path.

### End-to-end

- Production E2E verifies add-to-cart confirmation and cart badge.
- Homepage smoke verifies visible FAQ/contact headings, Instagram CTA, and working anchors.
- Chatbot E2E verifies `hi`, a suggested question, and the unknown-question fallback.
- Accessibility checks continue at 360, 768, and 1280 px, with an additional visual/manual check at 320 and 1440 px.

### Quality gates

- `npm test`
- `npm run lint`
- `npm run typecheck`
- `npm run format:check`
- `npm run build`
- production `npm start` plus `E2E_PRODUCTION=1` Playwright suite

## 8. Definition of done

- Customers can see and hear that an item was added to the cart.
- The header exposes the current total cart quantity.
- Vietnamese headings render without broken spacing or fallback glyphs on Windows.
- FAQ and contact are visually clear on the homepage and anchor navigation is not hidden under the sticky header.
- `hi` produces a welcoming approved answer, starter prompts work, and unknown questions still fall back safely.
- All automated quality gates pass and the production UI is manually reviewed at mobile and desktop widths.
