# QR Source Binding History

A binding records the source, exact published survey version, constrained context UUIDs, governed reason, `effective_from`, optional `ended_at`, creator, and creation time. A partial unique index permits only one row with no `ended_at` per source.

Binding or rebinding locks the source transactionally. It validates that the target version is currently `PUBLISHED` and its template `ACTIVE`, closes the prior interval, creates a new row, increments the source version, and appends audit/outbox evidence in one serializable transaction. Prior rows are never updated except to set their terminal `ended_at`; they are never deleted.

The stable source reference may remain during a prospective version or context change. A material context move remains a governed rotation trigger and must be handled explicitly by administration; this implementation does not infer physical meaning from opaque context references.
