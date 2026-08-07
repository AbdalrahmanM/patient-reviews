# QR Source Security and Privacy

Administration is backend-authorized. Inventory/detail/history require `qr_source.read`; artifact generation requires `qr_source.manage`; all unsafe source mutations require `qr_source.manage`, global scope, `STEP_UP_VERIFIED`, and CSRF. Withdrawal independently requires `survey.publish`. Canonical Phase 3 explicit-deny, disabled-user, inactive-identity, and assignment checks remain authoritative.

Public references are routing identifiers, not authentication secrets. They are 32 random bytes encoded as base64url with a fixed prefix, unique, non-sequential, server-generated, rotatable, and format-constrained in the database. URLs contain only the public web origin, fixed `/survey/` path, and public reference. They contain no patient/staff identity, organizational detail, internal ID, role, permission, claim, cookie, session, CSRF value, or answer.

Audit metadata is allowlisted and excludes public codes, QR bytes, content bodies, contexts, request bodies, IP addresses, user agents, and authentication material. Mutations and required audit/outbox rows share a transaction. Public lookup failures are deliberately not persisted at high volume.
