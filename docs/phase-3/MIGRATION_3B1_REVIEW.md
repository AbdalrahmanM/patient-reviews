# Phase 3B1 Migration Review

Migration: `20260802190000_phase_3b1_authentication_sessions`

## Manual SQL review

- Adds only `AuthTransactionStatus`, `auth_transaction`, and `auth_session`; no Phase 3A object is dropped or rewritten.
- `state_hash` and `token_hash` are unique fixed-length SHA-256 representations. There is no plaintext state, nonce, verifier, code, token, cookie, or provider-claim column.
- The PKCE verifier has separate AES-GCM ciphertext, IV, and authentication-tag columns.
- Expiry, status/expiry, internal-user session, external-identity, and cleanup indexes support bounded authentication paths.
- `RESTRICT` foreign keys prevent deleting a user or identity while session history references it.
- checks enforce expiry ordering, allowed locale/strength, positive version, revocation pairing, local-path form, and transaction lifecycle consistency.
- Existing provider/tenant/subject uniqueness from Phase 3A protects JIT linkage.
- No patient, survey, QR, response, case, report, notification, connector, or production-resource table is introduced.

## Safety result

**Source requirement.** The migration is additive and preserves published identity/authorization and audit data. It was applied to the isolated PostgreSQL test database before integration tests.

**Recommendation.** Production rollout should back up and validate the target database, apply through the approved deployment process, and monitor index/constraint creation.

**[DECISION REQUIRED].** This review is not production migration approval; Azure deployment timing, rollback operations, retention, and cleanup scheduling remain owner/operations decisions.
