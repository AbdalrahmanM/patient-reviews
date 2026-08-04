# QR Source Lifecycle

New sources are `INACTIVE`. A source may become `ACTIVE` only with exactly one current binding to an `ACTIVE` template's `PUBLISHED` version. `ACTIVE` may become `SUSPENDED`; `SUSPENDED` may return to `ACTIVE` only while the binding remains distributable. Any non-retired source may become `RETIRED`; retirement is irreversible.

Suspension, retirement, public-reference rotation, and survey withdrawal take effect immediately because public resolution is a no-store database read. Rotation preserves source identity, lifecycle state, and bindings while replacing the only resolvable public reference. No lifecycle operation deletes history or silently rebinds a source.

Every mutation requires an optimistic version. Stale or invalid transitions return conflict semantics; unsafe commands are not automatically retried. Database checks enforce timestamp/status shape, and a trigger prevents lifecycle reversal after retirement.
