# Survey Publication Readiness

Readiness is deterministic and returns `{ ready, issues[] }`. Publication is rejected unless the result is ready.

Checks cover draft lifecycle, non-empty/contiguous ordering, unique codes, exactly six 1–5 rating questions, all TR/AR/EN survey/question/option/rating-label content, the structured reason question and localized `Other` option, and the fixed conditional-comment policy with a free-text target.

Issue entries use stable codes plus optional locale/question code; they do not disclose database identifiers or content. The same domain validator powers the validation endpoint and publication service. The database separately enforces relational, lifecycle, singleton, range, and immutability invariants.

Readiness means structurally publishable under approved Version 1 rules. It is not production content approval and does not close DEC-031 or any pilot/production gate.
