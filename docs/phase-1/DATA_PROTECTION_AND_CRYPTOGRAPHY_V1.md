# Data Protection and Cryptography - Version 1

## Required properties and open production choices

The design requires HTTPS-only transport, HSTS, platform encryption at rest, and application-level authenticated encryption for phone numbers. It does not select the exact production cipher, key owner, rotation interval, Azure region, retention period, or backup duration. Those remain DEC-023, DEC-026, DEC-021, and DEC-028.

## Cryptographic data flow

```mermaid
flowchart LR
  P["Patient input\nsynthetic until approval"] -->|"HTTPS"| API["ContactRequests validation"]
  API --> N["Normalize to E.164"]
  N --> E["Authenticated encryption\nplaintext in bounded memory"]
  MI["Managed Identity"] --> KV["Azure Key Vault\nkey-version boundary"]
  KV -->|"authorized key operation/version"| E
  E --> C[("PostgreSQL\nciphertext + IV/nonce + tag + algorithm/key versions + context reference")]
  C --> D["Authorized decryption workflow"]
  KV --> D
  D -->|"non-cacheable temporary display"| S["Eligible scoped staff after step-up"]
  E -. "safe outcome only" .-> A["Audit/telemetry allowlist"]
  D -. "attempt/outcome; never value" .-> A
```

## Phone protection envelope

| Element | Logical rule |
| --- | --- |
| Plaintext input | Collected only after explicit contact request; validate and normalize to E.164 before encryption |
| Ciphertext | Persisted opaque encrypted value; never audit/log/export/email |
| Nonce/IV and authentication tag | Unique and stored with ciphertext as required by selected authenticated-encryption scheme |
| Algorithm/key version | Explicit governed identifiers support safe decrypt and future migration; no implicit defaults |
| Associated data/context | Bind ciphertext to stable purpose and record/context identifiers so swapping fails; associated data contains no secret or mutable label |
| Masked projection | Derived/stored under approved rule; protected by `phone.masked_read`; never treated as public |
| Key lookup | Resolve exact approved key version through Key Vault using Managed Identity and minimum operations |

Encryption and response/contact/case creation participate in the response acceptance transaction. An encryption failure produces no accepted response, phone, case, audit, or outbox partial state and returns a retryable safe error without cryptographic detail.

## Decryption boundary

Decrypt only after active user, explicit eligible `phone.decrypt`, explicit-deny check, object scope, active contact-use state, purpose confirmation, and step-up. Key Vault is not called before policy permits. Plaintext is returned only in a non-cacheable response for temporary display; it is never written back, placed in client storage, copied to telemetry, or included in subsequent API bodies by design. Every attempt/outcome is audited without plaintext, masked value, or ciphertext.

## Key lifecycle

- Key material remains in Key Vault; application configuration stores only safe key identifiers/versions.
- Managed Identity is workload-specific and least-privileged. Development/Staging use separate vaults/keys and synthetic numbers.
- Rotation introduces a new active version for encryption while retaining controlled decrypt access to needed older versions under policy.
- Re-encryption is a resumable, idempotent, audited migration that authenticates old context, encrypts with the approved new version, verifies, and atomically replaces the stored envelope/version. It never exposes plaintext in logs/files.
- Key loss, disablement, compromise, recovery, escrow/break-glass, version retention, and rotation interval require DEC-023 approval and test evidence.

## Transport, storage, browser, and memory controls

- Redirect or reject HTTP at approved ingress; HSTS is enabled only after domain/subdomain readiness. TLS termination/re-encryption and certificates remain DEC-027.
- PostgreSQL, Blob, backups, and telemetry stores use platform at-rest encryption plus least-privilege/private access; application phone encryption remains independent.
- Reports/exports inherit the highest data class, use private Blob storage, content hashes, authorized access, non-public identifiers, and expiry/download controls under DEC-020/030.
- Sensitive responses set appropriate `Cache-Control`/`Pragma`, prevent shared caching, and avoid service-worker/browser persistence. QR/public URLs contain no sensitive context.
- Plaintext lifetimes are bounded to the operation; language runtimes may not guarantee physical zeroization, so the design avoids copies, long-lived objects, exceptions, dumps, and diagnostic capture.

## Safe errors and observability

External errors use generic validation/unavailable/internal categories and correlation IDs. They never reveal algorithm, key version existence, vault status, ciphertext validity, or whether a phone exists. Logs/telemetry prohibit phone in any form, free text, keys, secrets, tokens, cookies, sessions, ciphertext, tags, IVs, or raw request bodies. Metrics count safe operation outcomes/latency by category only.

## Deletion, anonymization, backup, and copies

The logical model supports active, withdrawn/use-disabled, retention-held, legal-hold, disposition-pending, anonymized/deleted, and purge-evidence states where applicable. Exact transitions/durations remain DEC-021. Backups cannot be silently edited; the approved policy must define expiry, restore-time reapplication of disposition, and purge evidence. Production patient data must never be copied to Development/Staging or personal tools. Only clearly synthetic numbers/content are allowed until formal privacy/legal approval.

## Planned verification

E.164 validation, envelope round-trip, nonce uniqueness property, wrong context/key/version/tamper rejection, encryption rollback, KV outage, least-privilege identity, rotation/re-encryption interruption, authorization/step-up/no-KV-on-deny, cache headers/browser storage, audit/log redaction, Blob/report access, backup/restore policy evidence. Threats: TH-ID-001/003/005/008/009, TH-TMP-008/012, TH-EOP-009, TH-PRIV-001/002.
