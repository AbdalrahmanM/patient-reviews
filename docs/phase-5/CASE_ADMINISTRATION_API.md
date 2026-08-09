# Case Administration API

- `GET /api/v1/cases`: bounded cursor page (`1..100`) with allowlisted status/priority filters.
- `GET /api/v1/cases/{opaque-reference}`: safe case evidence and triggering question codes/ratings.
- `PATCH /api/v1/cases/{opaque-reference}/status`: governed transition with `expectedVersion`; CSRF applies globally.

Responses exclude database IDs, hashes, tokens, identity claims, free-text answers, and security metadata.
