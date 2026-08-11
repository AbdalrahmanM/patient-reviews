# QR Administration UX

`/[locale]/staff/qr-sources` and its detail route use the Phase 4B administration API. The bounded list supports safe search/status filtering and source creation. Detail shows lifecycle, current immutable published-version binding, constrained context, effective-dated history, and only the current canonical public URL.

Activate, suspend, reactivate, retire, rebind, and rotate use optimistic concurrency and fresh CSRF. Dangerous operations require confirmation. Retirement is labeled irreversible. Rotation replaces the displayed URL; an old public reference is never presented as valid.

Authenticated SVG preview/download and PNG download use the server artifact endpoints. The QR resolves to `/survey/{publicSourceReference}` and contains no department, patient, database, or administration identifier.

Creation remains a two-stage governed workflow. `POST /admin/qr-sources` intentionally accepts only `machineCode` and creates an inactive, unbound source. A separate binding mutation selects an exact `PUBLISHED` survey-version reference and governed distribution context; a separate lifecycle mutation activates it. An inactive or unbound source cannot resolve to a usable patient survey, so creation never silently selects a draft or arbitrary survey.

The QR detail page supports both initial binding and later rebinding. Initial binding requires explicit selections for an eligible published survey version and a governed context; draft and archived-survey versions are not offered. Activation remains unavailable until the source has a current valid binding. Once active and resolvable, the page displays the canonical patient URL and protected QR artifact.

All QR mutations retain `STEP_UP_VERIFIED`. When creation returns `STEP_UP_AUTHENTICATION_REQUIRED`, the web UI starts the existing server-bound Entra Authentication Context flow with the allowlisted `OTHER_APPROVED_SENSITIVE_ACTION` purpose, synchronizer CSRF token, and a validated localized return path. The Authentication Context is requested and verified through the existing `acrs` implementation. Success returns to the QR administration page with a review-and-retry notice; the unsafe creation request is never replayed automatically. Failure, expiry, or cancellation follows the existing safe step-up failure path and creates no source.
