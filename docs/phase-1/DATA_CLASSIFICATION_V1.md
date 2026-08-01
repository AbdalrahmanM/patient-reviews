# Data Classification - Version 1

## Classification policy

Classification is based on the harm of unauthorized disclosure, alteration, or linkage. When a record combines classes, the highest class governs. All production data remains subject to DEC-021 retention and the hospital privacy/legal gate; no period is invented here.

| Level | Access expectations | Logging/export | Encryption/masking/environment | Retention and synthetic-data rule |
| --- | --- | --- | --- | --- |
| `PUBLIC` | Intentionally publishable without authentication, but integrity controlled | May be logged only when non-sensitive; export permitted as published content | TLS in transit; platform encryption at rest; no masking normally | Approved content lifecycle; synthetic data not required for genuinely public content |
| `INTERNAL` | Staff/system use; least privilege and authenticated administration where mutable | No unrestricted external logging; export only for approved operational purpose | TLS and at-rest encryption; mask internal IDs from public routes | DEC-021 placeholder; non-production may use fabricated configuration |
| `CONFIDENTIAL` | Permission and authorized scope; not publicly discloseable | Sanitized identifiers only in logs; scope-filtered and audited export | TLS, at-rest encryption, access-controlled stores; mask where presentation does not require detail | DEC-021 placeholder; synthetic records only outside approved production |
| `RESTRICTED_SENSITIVE` | Narrow permission, scope, purpose, and where required step-up; every sensitive path auditable | Never in technical logs, email, public events, or unrestricted exports | Strong encryption in transit/at rest; application encryption for phone; masking by default; production only after privacy/security gates | DEC-021/legal-hold compatible; only synthetic data until formal hospital privacy/legal approval |

## Data inventory and handling

| Data item | Class | Access, logging, export, encryption, masking | Environment/synthetic rule, retention placeholder, production dependency |
| --- | --- | --- | --- |
| Public survey content and translated messages | PUBLIC after publication; draft INTERNAL | Public read from exact active version; draft staff-only; content-change audit; export allowed as governed content; TLS/at rest | Fabricated content in non-production; lifecycle/retention DEC-021; translation approval DEC-031 |
| Public QR code | PUBLIC presentation, CONFIDENTIAL lookup/security material | May appear on label/URL; never log full codes in operational logs; no embedded context; protect inventory/export | Generated test codes only outside production; expiry/history DEC-021/025; entropy DEC-025 |
| Organization structure | INTERNAL | Authenticated scoped read; public route must not reveal it; changes audited; operational export permission-controlled | Fabricated structure in non-production; retention DEC-021; production network/access gates |
| Staff identity references | CONFIDENTIAL | Admin/identity services only; audit safe opaque internal user ID, never auth tokens/session IDs; no general export | Approved Entra test accounts only; retention DEC-021; DEC-017/029 |
| Permissions, roles, assignments, scopes, denies, doctor eligibility | RESTRICTED_SENSITIVE | Super-Admin/central policy only; changes step-up where required and audited; no external export by default | Synthetic principals/scopes in dev/test; retention DEC-021; DEC-017/029 access review |
| Survey response record/context | RESTRICTED_SENSITIVE | Scope-aware response/report access; never technical logs/email/public errors; exports permission/step-up controlled | Synthetic only until legal approval; retention/anonymization DEC-021 |
| Rating values | CONFIDENTIAL, elevated to RESTRICTED when linked to response/context | Scoped reads/aggregates; may appear only in authorized reports; no raw telemetry | Synthetic only outside approved production; DEC-021 |
| Patient free-text comments/reasons | RESTRICTED_SENSITIVE | Narrow scoped view; prohibited from logs, audit metadata, integration events, email, and general search indexes; authorized export only | Synthetic clearly fictional text; DEC-021/legal review |
| Structured dissatisfaction reason codes | CONFIDENTIAL when selected; taxonomy PUBLIC | Selected codes scoped; aggregate export allowed if authorized; exact version grouping | Synthetic selections outside production; DEC-021; taxonomy approval DEC-031 |
| Contact consent/request evidence | RESTRICTED_SENSITIVE | Purpose-limited scoped access; immutable events; not email/telemetry; authorized legal/export workflow only | Synthetic only; DEC-021 and formal privacy/legal owner approval |
| Encrypted phone value and cryptographic metadata | RESTRICTED_SENSITIVE | Ciphertext never logged/audited/exported; Key Vault-controlled operation; application authenticated encryption | Synthetic test numbers only; DEC-021/023 and privacy approval |
| Masked phone value | CONFIDENTIAL | Requires `phone.masked_read` and object scope; still prohibited from public routes/email/telemetry; no bulk export by default | Synthetic only; DEC-021/023 |
| Plaintext phone during authorized decryption | RESTRICTED_SENSITIVE | Ephemeral memory/display only; `phone.decrypt`+scope+step-up; non-cacheable; every attempt/outcome audited without value | Never persisted or used in non-production except approved synthetic number; DEC-023/017/021 |
| Case notes, contact outcomes, resolution/reopen summaries | RESTRICTED_SENSITIVE | Object-scoped permissions; no telemetry/events/email; export only when explicitly authorized | Synthetic only; DEC-021/privacy approval |
| Complaint classification | RESTRICTED_SENSITIVE | Separate authorized scoped action; activity+audit; no automatic inference | Synthetic only; DEC-021 and owner-defined classification permission DQ-001 |
| Case status/priority without content | CONFIDENTIAL | Scope-aware; safe identifiers/status may appear in internal events; aggregate reporting allowed | Synthetic outside production; DEC-021 |
| Audit events | CONFIDENTIAL, potentially RESTRICTED by linkage | `audit.read` Global; append-only; safe identifiers/metadata only; access/export audited; no patient content/ciphertext/tokens | Synthetic actor/target references in test; retention/tamper policy DEC-021/024 |
| Integration events | CONFIDENTIAL by default; highest payload class governs | Versioned allowlist; no free text/phone/tokens; connector-specific least privilege; delivery diagnostics sanitized | Synthetic only until connector approval; retention DEC-021; future contracts out of V1 |
| Technical telemetry | INTERNAL; CONFIDENTIAL if safe identifiers included | Operational teams only; no phone, comments, tokens, session IDs, QR codes, unrestricted bodies; no business export | Synthetic diagnostics in non-production; retention/alerts DEC-021/029 |
| Reports and snapshots | Highest included data class, normally CONFIDENTIAL or RESTRICTED | Reauthorize scope at generation and access; email summary contains no patient detail; snapshot immutable | Synthetic only until production approval; lifecycle DEC-020/021/030/031 |
| Generated exports/artifacts | Highest included data class, often RESTRICTED | Explicit permission, scope, purpose, audit, step-up when large, protected Blob access; no public link | Synthetic only in non-production; generation/expiry/download/disposal DEC-020/021/030 |
| Abuse signals/network pseudonyms | CONFIDENTIAL | Abuse/security access only; no aggressive fingerprint; no patient content; restricted export | Synthetic signals in test; parameters/retention/provider DEC-025 |
| Idempotency/session/authentication tokens | RESTRICTED_SENSITIVE | Store only protected digest where possible; never logs/audit/events/export; secure cookies | Generated per environment; short lifecycle value DEC-017/025; never copy production tokens |
| Report/job delivery metadata | INTERNAL or CONFIDENTIAL by recipient linkage | Operations/report owners; safe failure codes only; email addresses treated as staff identity | Synthetic recipients outside production; retention/retry DEC-018/019/021 |

## Mandatory controls by path

1. **Logs and telemetry:** structured allowlist; automated redaction is a defense in depth, not permission to send prohibited fields.
2. **Exports:** authorize before selecting data, bind artifact to requester/scope/purpose, record generation and access, and enforce DEC-020/030 before production.
3. **Non-production:** separate databases, app registrations, keys, storage, and approved test accounts; no copied production patient data.
4. **Integration:** event schema declares classification and prohibited fields; consumer approval must match purpose and retention.
5. **Retention:** each category carries a policy-state/legal-hold reference when implemented; absence of an approved period means no production launch, not indefinite retention.
