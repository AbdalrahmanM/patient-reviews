# Survey Domain Model

## Source requirements

- Categories are `DOCTORS`, `NURSING`, `DEPARTMENT`, and `SERVICE`.
- A reusable `SurveyTemplate` owns ordered `SurveyVersion` records.
- Version states are `DRAFT`, `PUBLISHED`, and `WITHDRAWN`; template states are `ACTIVE` and `ARCHIVED`.
- A template may have at most one editable draft and one active published version.
- Published content is immutable and future responses must link to the exact published version answered.

## Aggregate boundary

The survey module owns template identity, version content, translations, questions, options, rating labels, conditional policy, and publication records. Other modules receive deliberate contracts and may not modify survey persistence internals.

Administration references are opaque UUIDs. Machine codes are stable, bounded identifiers; internal database identifiers are never returned by the API. Optimistic versions protect mutable drafts. Database partial unique indexes and triggers enforce singleton draft/published states and published-content immutability.

`ARCHIVED` and `WITHDRAWN` represent retirement without deleting history. This phase exposes publication but no destructive or retirement endpoint.
