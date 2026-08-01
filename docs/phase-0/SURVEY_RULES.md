# Survey Rules

## Status and authority

This Phase 0 draft contains source rules and project-owner decisions approved on 2026-08-01. Canonical unresolved semantics reference `OWNER_DECISION_PACKET.md`.

## Survey definition

For each survey, the `SUPER_ADMIN` defines:

- Survey name.
- Category: doctors, nursing, department, or service.
- Supported languages.
- Questions and their order.
- Answer type.
- Whether each question is required.
- The Version 1 low-rating threshold of 3.
- Minimum comment length.
- Thank-you message.

Initial question types are star/numeric rating and free-text comment. Question editing by Department Managers is deferred until after Version 1.

## Languages and content

- Turkish, Arabic, and English are supported from the beginning, and their validation messages are stored as translatable content rather than hard-coded in one language.
- The patient selects a language after opening the QR source.
- Automatic browser-language detection is deferred until after Version 1.
- Questions, translations, and thank-you content are managed through the survey definition.

- `[DECISION REQUIRED: DEC-031]` Approve the authoring source, content approvers, fallback, publication completeness, rating labels, and RTL quality gate.

## Version lifecycle

1. A survey is created and edited as a draft.
2. When approved changes are published, a new immutable survey version becomes active prospectively.
3. Editing a published question creates a new draft rather than changing the published version that has responses.
4. Every response remains linked to the exact version the patient answered.

- Only `SUPER_ADMIN` manages translations and publication in Version 1.
- `[DECISION REQUIRED: DEC-009]` Define approval evidence, activation time, concurrent drafts, rollback, withdrawal, archival, and reactivation behavior.

## QR-source rules

- A survey template is distinct from a QR source.
- Each QR source uses an opaque public code that does not expose department, floor, or other internal information.
- The backend resolves the code to the survey template and physical location.
- One survey template can be reused across multiple locations through different QR sources.
- A QR source can be deactivated or have its linked survey changed.
- Separate physical QR sources are required wherever location-level analysis is required.
- Doctor surveys follow the same template-plus-location-source pattern.

- `[DECISION REQUIRED: DEC-010]` Define opaque-code entropy, rotation/collision handling, invalid/deactivated responses, effective-dated assignment history, approval/audit, and physical-label control.
- `[DECISION REQUIRED: DEC-004]` Define the department/unit/floor/location hierarchy.

## Low-rating comment rule

When any rating is 3 or below, a reason field is shown and becomes mandatory.

The source suggests initial reason constraints:

- At least four words.
- At least 20 characters after trimming extra whitespace.
- At most 1000 characters.

Both the mobile interface and backend enforce validation. The API rejects invalid manual or JavaScript-bypassing submissions.

- The client and backend reject a missing reason or a reason shorter than the configured minimum.
- `[DECISION REQUIRED: DEC-008]` Approve the minimum unit/default, maximum, and multilingual normalization rule.

## Negative-case rule

The approved rule states that any rating of 3 or below:

1. Saves the response.
2. Creates a `FollowUpCase`.
3. Calculates priority automatically.
4. Shows a badge in the relevant manager's dashboard.
5. Includes the case in the daily report.

Priority by lowest rating:

| Lowest rating | Priority |
| --- | --- |
| 3 | Medium |
| 2 | High |
| 1 | Critical |

- `[DECISION REQUIRED: DEC-007]` Define case cardinality and the rating used for priority when a response has multiple low-rating answers.
- Version 1 rating behavior outside the approved 1-5 scale requires a later approved scope decision.

## Submission and abuse controls

- Use an idempotency key/token for each submission attempt.
- Rate-limit by IP and QR source; do not rely on IP alone.
- Use an anonymous session cookie.
- Require a reasonable minimum completion time.
- Detect repeated identical submissions.
- Show CAPTCHA only for suspicious behavior.
- Log abuse indicators without aggressive device fingerprinting.
- A one-time visit token is a future enhancement.

- `[DECISION REQUIRED: DEC-025]` Define idempotency lifetime, duplicate window, minimum time, rate limits, suspicion rules, CAPTCHA provider, cookie lifetime, and abuse-log retention.

## Contact request

The patient may optionally request contact. A follow-up case can store whether contact was requested and an encrypted phone number.

- `[DECISION REQUIRED: DEC-013]` Approve multilingual contact-consent evidence, phone validation, purpose, authorized users, workflow, withdrawal, and deletion states.
