# Survey Rules - Version 1

## Status and authority

Approved Phase 0 logical baseline. Production content approval and public-abuse parameters remain open under DEC-025 and DEC-031.

## Survey definition and ownership

Only `SUPER_ADMIN` may create surveys, edit drafts/translations, publish or withdraw versions, and manage QR sources in Version 1. Each template defines its name, category, supported languages, ordered questions, required flags, validation rules, translated messages, and thank-you content.

Version 1 question types are:

- star/numeric rating;
- free text; and
- versioned single choice.

Turkish, Arabic, and English are supported from the beginning; Arabic supports RTL. Patient-facing content and validation messages are managed translated content. Automatic browser-language detection and Department Manager question editing remain excluded.

## Publication lifecycle

- One editable draft and one active published version may exist per survey template.
- Publication activates a version immediately and prospectively.
- Published versions are immutable.
- Editing published content creates a new draft.
- Rollback publishes a new version based on a previous version; an old version is never made mutable.
- Withdrawal disables future use of the active version and does not alter prior responses.
- Publication records `published_by_user_id`, `published_at_utc`, `source_version_id` when applicable, `version_number`, `content_hash`, an optional publication note, an audit event, and correlation ID.
- Every response remains linked to the exact version answered.

Final translation approvers, fallback/completeness policy, and Arabic RTL/accessibility/print production gate remain `[DECISION REQUIRED: DEC-031]`.

## Low-rating rules

Any rating at or below 3:

1. displays and requires a free-text reason;
2. displays a separate structured dissatisfaction-reason single-choice question;
3. creates one follow-up case for the accepted response; and
4. contributes the case to the applicable dashboard and daily reporting.

The free-text reason must pass both configurable defaults:

- minimum 4 words;
- minimum 20 normalized characters; and
- maximum 1000 characters.

Validation uses Unicode-aware, locale-aware word segmentation, NFC normalization, surrounding-whitespace trimming, and repeated-internal-whitespace collapse for counting. The safely submitted original text is preserved. Client and backend validation produce the same logical result, and the backend is authoritative.

The structured reason is additional to the free-text explanation and never replaces it. Choices are `SUPER_ADMIN`-managed, translated, versioned content and include `Other`. Selected reason codes are stored with the response and its case. No AI analysis is used and staff do not silently alter the patient's comment.

## Case trigger and priority

One qualifying response creates one case. Priority uses the lowest rating in that response: 3 = `MEDIUM`, 2 = `HIGH`, 1 = `CRITICAL`. The case stores references to all triggering rating answers and avoids unnecessary duplication of contact information and comments. Lifecycle rules are in `CASE_LIFECYCLE_V1.md`.

## QR-source lifecycle

- A survey template and QR source are separate concepts.
- Public codes are opaque and reveal no internal or patient information.
- Multiple location-specific QR sources may reuse one template.
- Assignments are effective-dated and resolved server-side.
- Every response captures resolved department, unit, floor, location, and QR-source context; later relinking does not rewrite history.
- Only `SUPER_ADMIN` may create, relink, deactivate, or rotate a QR source.
- Relinking affects future submissions only.
- Rotate a code for loss/compromise, unauthorized copying or suspicious misuse, a move to a materially different department/unit/floor/location, or another unsafe-code determination. Minor display-name corrections do not require rotation.
- Invalid, expired, rotated, or deactivated codes display a generic localized unavailable message without revealing internal identifiers or department existence.
- Every QR lifecycle action is audited.

QR entropy and collision handling are not DEC-010. They remain a production decision under `[DECISION REQUIRED: DEC-025]`, together with rate limits, idempotency/duplicate windows, minimum completion time, anonymous-cookie duration, CAPTCHA/privacy rules, false-positive handling, and abuse-log retention.

## Contact request

Contact is optional and unchecked by default. Phone collection occurs only after explicit request and only for follow-up about the submitted feedback and related case. Evidence, E.164 normalization, encryption, masked display, controlled decryption, withdrawal, and future disposition follow `PRIVACY_LOGICAL_BASELINE.md`.

## Submission protection

The approved control families are idempotency, IP and QR-source rate limits, an anonymous session cookie, minimum completion time, repeated-identical-submission detection, risk-triggered CAPTCHA, and privacy-preserving abuse logging. Exact production values/providers remain DEC-025. A one-time visit token remains post-Version 1.
