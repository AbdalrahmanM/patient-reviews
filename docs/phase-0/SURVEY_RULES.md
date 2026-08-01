# Survey Rules

## Status and authority

This Phase 0 draft contains only rules stated by the primary architecture source. Unresolved semantics are marked **[DECISION REQUIRED]**.

## Survey definition

For each survey, the Admin defines:

- Survey name.
- Category: doctors, nursing, department, or service.
- Supported languages.
- Questions and their order.
- Answer type.
- Whether each question is required.
- Low-rating threshold.
- Minimum comment length.
- Thank-you message.

Initial question types are star/numeric rating and free-text comment. Additional question types may be added later.

## Languages and content

- Arabic, Turkish, and English validation messages are stored as translatable content rather than hard-coded in one language.
- The patient selects a language after opening the QR source.
- Questions, translations, and thank-you content are managed through the survey definition.

- [DECISION REQUIRED] Approve which language is the authoring source, translation approval roles, fallback behavior, and publication completeness rules.
- [DECISION REQUIRED] Approve the rating scale labels and RTL presentation requirements beyond basic Arabic support.

## Version lifecycle

1. A survey is created and edited as a draft.
2. When approved changes are published, a new immutable survey version becomes active prospectively.
3. Editing a published question creates a new draft rather than changing the published version that has responses.
4. Every response remains linked to the exact version the patient answered.

- [DECISION REQUIRED] Define publication approvers, approval evidence, activation time, concurrent drafts, rollback, withdrawal, and archival behavior.
- [DECISION REQUIRED] Define whether an inactive version can be reactivated or must be republished as a new version.

## QR-source rules

- A survey template is distinct from a QR source.
- Each QR source uses an opaque public code that does not expose department, floor, or other internal information.
- The backend resolves the code to the survey template and physical location.
- One survey template can be reused across multiple locations through different QR sources.
- A QR source can be deactivated or have its linked survey changed.
- Separate physical QR sources are required wherever location-level analysis is required.
- Doctor surveys follow the same template-plus-location-source pattern.

- [DECISION REQUIRED] Define opaque-code entropy, expiry/rotation, collision handling, and invalid/deactivated-source responses.
- [DECISION REQUIRED] Define whether reassignment creates an effective-dated history and what audit/approval is required.
- [DECISION REQUIRED] Define location hierarchy and QR label inventory/ownership.

## Low-rating comment rule

When a rating is at or below the configured threshold, the comment field becomes mandatory.

The source suggests configurable initial comment constraints:

- At least four words.
- At least 20 characters after trimming extra whitespace.
- At most 1000 characters.

Both the mobile interface and backend enforce validation. The API rejects invalid manual or JavaScript-bypassing submissions.

- [DECISION REQUIRED] Confirm whether the suggested limits are approved defaults.
- [DECISION REQUIRED] Confirm whether both minimums must pass and define multilingual word-count and whitespace-normalization rules.
- [DECISION REQUIRED] Define whether the threshold is per question, survey, category, or version and which ratings trigger the comment.

## Negative-case rule

The source states that a rating of 3 or below:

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

- [DECISION REQUIRED] Reconcile this fixed trigger with the configurable low-rating threshold.
- [DECISION REQUIRED] Define whether the lowest rating is calculated per response, question group, location, or another unit.
- [DECISION REQUIRED] Define behavior for rating scales other than 1–5.

## Submission and abuse controls

- Use an idempotency key/token for each submission attempt.
- Rate-limit by IP and QR source; do not rely on IP alone.
- Use an anonymous session cookie.
- Require a reasonable minimum completion time.
- Detect repeated identical submissions.
- Show CAPTCHA only for suspicious behavior.
- Log abuse indicators without aggressive device fingerprinting.
- A one-time visit token is a future enhancement.

- [DECISION REQUIRED] Define idempotency lifetime, duplicate window, minimum time, rate limits, suspicion rules, CAPTCHA provider, cookie lifetime, and abuse-log retention.

## Contact request

The patient may optionally request contact. A follow-up case can store whether contact was requested and an encrypted phone number.

- [DECISION REQUIRED] Approve multilingual contact-consent wording, phone validation, purpose, authorized users, contact workflow, and retention/deletion rules.
