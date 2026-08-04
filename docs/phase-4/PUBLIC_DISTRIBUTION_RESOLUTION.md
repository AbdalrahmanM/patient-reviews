# Public Distribution Resolution

`GET /api/v1/public/survey-sources/:publicSourceReference?locale=tr|ar|en` is anonymous and read-only. It validates the exact `qrs_` reference shape, requires an `ACTIVE` source, exactly one current binding, an `ACTIVE` template, and a `PUBLISHED` version. All malformed, unknown, rotated, inactive, suspended, retired, unbound, incomplete, or withdrawn states collapse to the same generic not-found presentation.

The safe manifest contains only the public source reference, distinct public survey-version reference, category, locale/direction, localized survey text, ordered questions/options/rating labels, publication time, and conditional-comment rendering policy. It contains no database ID, administration reference, organizational context, actor, permission, session, token, or patient data. Missing required locale content fails closed; there is no silent language fallback. Arabic returns `rtl`.

Responses use JSON, `nosniff`, `no-referrer`, restrictive CSP, and `Cache-Control: no-store, max-age=0`. The resolver creates no cookie, session, response, answer, audit flood, or mutation. Gateway/WAF rate limits remain a deployment requirement under DEC-025; Phase 4B adds no privacy-invasive IP persistence.
