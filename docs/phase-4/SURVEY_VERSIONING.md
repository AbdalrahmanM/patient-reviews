# Survey Versioning

A newly created template receives version 1 as its only draft. After publication, a later draft is cloned from an explicitly selected published version. Cloning preserves stable question/option codes and content while assigning new version-specific opaque references. A serializable transaction plus advisory aggregate lock prevents concurrent draft creation and duplicate version numbers.

Draft writes require an optimistic `expectedVersion`. Stale writes return a safe conflict and emit `SURVEY_ADMIN_CONFLICT_REJECTED` audit evidence. Question updates also use a question version.

Publication atomically:

1. validates draft state and optimistic version;
2. withdraws the previously active published version, if any;
3. publishes the draft with a deterministic content hash;
4. appends a publication record, audit event, and integration-outbox record.

Database triggers reject updates or deletes to published/withdrawn content. New drafts are the only supported path for changing published content. Publication does not activate or create a QR source.
