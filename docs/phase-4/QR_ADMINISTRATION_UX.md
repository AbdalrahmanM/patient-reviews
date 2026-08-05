# QR Administration UX

`/[locale]/staff/qr-sources` and its detail route use the Phase 4B administration API. The bounded list supports safe search/status filtering and source creation. Detail shows lifecycle, current immutable published-version binding, constrained context, effective-dated history, and only the current canonical public URL.

Activate, suspend, reactivate, retire, rebind, and rotate use optimistic concurrency and fresh CSRF. Dangerous operations require confirmation. Retirement is labeled irreversible. Rotation replaces the displayed URL; an old public reference is never presented as valid.

Authenticated SVG preview/download and PNG download use the server artifact endpoints. The QR resolves to `/survey/{publicSourceReference}` and contains no department, patient, database, or administration identifier.
