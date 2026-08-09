# Phase 5A Test Matrix

| Area       | Evidence                                                                                              |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| Domain     | UUID/idempotency format, normalization, duplicates, required/type/rating/choice/comment rules         |
| HTTP       | anonymous JSON contract, strict DTO/header/source/version errors, safe acknowledgements               |
| PostgreSQL | migration, atomic multi-answer insert, attribution, replay/concurrency, restrictive FKs, immutability |
| Web        | TR/AR/EN and RTL, conditional rendering, completeness, submit/retry/success and state clearing        |
| Security   | no client-trusted IDs/identity/metadata, no update/delete route, no sensitive logging/storage         |

Final command results are recorded in `PHASE_5A_REVIEW_REPORT.md` after execution.
