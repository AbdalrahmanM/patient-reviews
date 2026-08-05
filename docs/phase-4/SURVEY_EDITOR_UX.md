# Survey Editor UX

The editor is a four-part workflow: translations, questions/policy, readiness, and preview/publication. It supports only `DOCTORS`, `NURSING`, `DEPARTMENT`, `SERVICE` and `RATING`, `FREE_TEXT`, `SINGLE_CHOICE`.

TR/AR/EN survey text, question text, rating labels, and choice labels are editable. Questions can be added, updated, deleted, and deterministically reordered with keyboard-accessible up/down buttons. The approved fixed conditional-comment policy can target a free-text question.

Every mutation obtains a fresh CSRF token and sends the current aggregate/question version. Safe UI states distinguish stale writes, authentication, permission denial, CSRF expiry, and step-up. Unsaved input stays in component state until a successful reload. Publication and withdrawal require explicit confirmation; published content is never mutated.

Readiness issues come from the backend and are displayed without duplicating publication policy in the web application. Preview cards are marked `DRAFT` and use locale-specific direction.
