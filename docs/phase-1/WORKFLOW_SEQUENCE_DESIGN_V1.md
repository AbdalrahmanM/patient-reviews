# Workflow Sequence Design - Version 1

## Status and notation

This document refines approved Phase 0 and Phase 1A behavior. It does not implement code or set production-only values. Every workflow row defines actors/modules, preconditions/trust boundaries, sequence/validation/security, transaction/idempotency/evidence, failure/recovery/user behavior, classification, traceability, and planned tests. Public errors use the canonical localized model in `API_BOUNDARIES_V1.md` and never disclose internal existence or identifiers.

Abbreviations: **P** patient, **SA** Super Admin, **S** staff user, **W** Worker, **Web/API/DB/KV/Blob/IdP/Mail** are the named trust boundaries; **Tx** database transaction; **Idem** idempotency; **AE** AuditEvent; **CA** CaseActivity; **DE** domain/integration event; test classes **U/I/C/E/S** are unit, integration, contract, E2E, and security.

## Cross-workflow rules

1. External input is untrusted and server validated. Staff operations evaluate identity, tenant, active internal user, assignments, deny precedence, permission, scope, doctor eligibility, and step-up in that order.
2. A failed atomic mutation leaves no partial response, case, trigger, audit, or outbox state. Retries use the original idempotency key/correlation where defined.
3. Patient-facing failures are localized and privacy-safe. Staff errors distinguish authentication, permission, scope, version, and state only after an authorization-safe lookup.
4. Sensitive values never enter URLs, QR payloads, email, telemetry, audit metadata, or integration payloads.
5. Threat IDs refer to `THREAT_MODEL_V1.md`; tests refer to `SECURITY_TEST_STRATEGY_V1.md`.

## Representative sequence diagrams

### Public submission and low-rating case

```mermaid
sequenceDiagram
  actor P as Patient
  participant Web as Public Web
  participant Abuse as AbusePrevention
  participant API as PublicSurvey/Responses
  participant Crypto as ContactRequests/Key Vault
  participant Cases as Cases
  participant DB as PostgreSQL
  P->>Web: Open opaque QR code and choose locale
  Web->>API: Resolve code and create anonymous session
  API->>Abuse: Assess minimized signals
  Abuse-->>API: NORMAL/ELEVATED/SUSPICIOUS/BLOCKED
  API-->>Web: Exact published presentation or generic localized failure
  P->>Web: Submit typed answers and optional contact request
  Web->>API: Submission + session + idempotency key
  API->>API: Validate exact version and low-rating rules
  opt Contact requested
    API->>Crypto: Normalize E.164 and encrypt
  end
  API->>DB: Begin atomic acceptance transaction
  API->>DB: Response, answers, snapshot, idempotency outcome
  opt Any rating <= 3
    API->>Cases: Create one case, all triggers, lowest-rating priority
  end
  API->>DB: Audit and outbox records
  DB-->>API: Commit all or roll back all
  API-->>Web: Opaque completion reference
  Web-->>P: Localized thank-you
```

### Survey publication and QR lifecycle

```mermaid
sequenceDiagram
  actor SA as Super Admin
  participant API as Staff API
  participant Auth as Authorization
  participant Surveys as Surveys/Publication
  participant QR as QRSources
  participant Audit as Audit/Outbox
  participant DB as PostgreSQL
  SA->>API: Draft or lifecycle command with version precondition
  API->>Auth: Evaluate permission, scope, deny, step-up if applicable
  Auth-->>API: Permit or deny
  API->>Surveys: Validate draft completeness and immutable snapshot
  Surveys->>DB: Publish/withdraw record + content hash
  Surveys->>Audit: Append safe audit and event in same transaction
  DB-->>Surveys: Commit or rollback
  opt QR create/relink/rotate/deactivate
    API->>QR: Effective-dated prospective command
    QR->>DB: Assignment/rotation evidence + audit + outbox
  end
```

### Staff identity and authorization

```mermaid
sequenceDiagram
  actor S as Staff user
  participant IdP as Microsoft Entra ID
  participant Web as Dashboard
  participant API as Authenticated API
  participant Identity as Identity/Users
  participant Policy as Authorization
  participant Audit as Audit
  S->>IdP: Organizational sign-in
  IdP-->>Web: Validated issuer/tenant subject token
  Web->>API: Establish secure local session
  API->>Identity: Resolve tenant ID + immutable object ID; JIT link
  Identity->>Identity: Reject disabled user
  API->>Policy: Permission + active assignments + deny + scope + doctor eligibility
  opt Sensitive operation
    Policy->>Policy: Require sufficient authentication strength
  end
  Policy-->>API: Permit or safe denial
  API->>Audit: Append outcome with safe metadata
```

### Case command

```mermaid
sequenceDiagram
  actor S as Authorized staff
  participant API as Staff API
  participant Auth as Authorization
  participant Cases as Cases
  participant Audit as Audit
  participant DB as PostgreSQL
  S->>API: Case command + expected version + idempotency key
  API->>Auth: Permission, object scope, doctor eligibility, deny
  Auth-->>API: Permit
  API->>Cases: Validate state transition and evidence
  Cases->>DB: Case change + immutable CaseActivity
  Cases->>Audit: Safe AuditEvent + outbox event
  DB-->>Cases: Atomic commit or rollback
  Cases-->>API: Updated authorized projection
```

### Phone decryption

```mermaid
sequenceDiagram
  actor S as Eligible staff
  participant API as Staff API
  participant Auth as Authorization
  participant Contact as ContactRequests
  participant KV as Azure Key Vault
  participant Audit as Audit
  S->>API: Decrypt request with purpose and fresh step-up
  API->>Auth: phone.decrypt + object scope + eligibility + no deny
  Auth-->>API: Permit or deny
  API->>Contact: Load ciphertext and consent/use state
  Contact->>KV: Resolve approved key version and decrypt
  KV-->>Contact: Plaintext in bounded memory
  Contact->>Audit: Record attempt/outcome without phone value
  Contact-->>S: Non-cacheable temporary display
```

### Report generation and delivery

```mermaid
sequenceDiagram
  participant W as Worker
  participant Reports as Reports
  participant Auth as Authorization
  participant DB as PostgreSQL
  participant Blob as Blob Storage
  participant Mail as Email Provider
  W->>DB: Claim unique scheduled run lease
  W->>Reports: Generate for fixed Istanbul period and authorized scope
  Reports->>Auth: Apply scope before aggregation
  Reports->>DB: Persist immutable snapshot/run state
  Reports->>Blob: Stage and finalize protected artifact
  Reports->>DB: Mark artifact ready + outbox event
  W->>Mail: Detail-free summary and secure dashboard link
  W->>DB: Append delivery attempt/outcome
```

### Audit/outbox delivery

```mermaid
sequenceDiagram
  participant M as Business module
  participant DB as PostgreSQL
  participant W as Worker
  participant C as Approved consumer
  M->>DB: Business mutation + AuditEvent + audit/integration outbox
  DB-->>M: Atomic commit
  W->>DB: Claim event lease
  W->>C: Versioned envelope keyed by eventId
  C->>C: Deduplicate eventId atomically with effect
  C-->>W: Success, retryable failure, or terminal rejection
  W->>DB: Append delivery attempt; preserve original meaning
```

## Public patient workflow catalog

All public rows cross P->Web->API and, where shown, API->DB/KV/CAPTCHA. Authentication is none; authorization is the exact opaque session/QR resolution context. Classification is CONFIDENTIAL except accepted responses/contact/free text, which are RESTRICTED_SENSITIVE.

| ID / workflow | Actors, owner, participants; preconditions/boundaries | Normal sequence, validation, authorization/scope | Tx, idempotency, evidence/events | Failure, rollback/retry, localized UX | Trace / threats / tests |
| --- | --- | --- | --- | --- | --- |
| WF-PUBLIC-001 Resolve valid QR | P; PublicSurvey, QRSources; active opaque code | Bound code; server resolves active effective assignment and published version | Read-only; safe abuse signal only | DB/timeout => generic unavailable; retry safe | `FR-QR-001`-`010`; TH-ABUSE-002, TH-ID-006; I/E/S |
| WF-PUBLIC-002 Invalid/expired/rotated/deactivated QR | P; PublicSurvey/QRSources | All invalid states collapse to one result; no internal existence | Read-only; minimized probe signal | `INVALID_OR_UNAVAILABLE_QR`; retry after temporary failure only | `FR-QR-010`; TH-ID-006, TH-ABUSE-002; U/E/S |
| WF-PUBLIC-003 Create anonymous session | P; PublicSurvey/AbusePrevention | Valid resolution, locale, bounded request; opaque secure reference | Idem key; persist session/context; no identity | Rate/expiry => localized safe error; no partial session | `FR-PATIENT-001`-`005`; TH-SPF-004, TH-ABUSE-003; I/E/S |
| WF-PUBLIC-004 Select TR/AR/EN | P; PublicSurvey | Allowlisted explicit locale; Arabic direction metadata | Session update before submission; retry same value | Unsupported locale => managed validation error | `NFR-I18N-001`-`005`; TH-TMP-006; U/E |
| WF-PUBLIC-005 Load exact version/translations | P; PublicSurvey/Publication | Session pins exact active published version and locale; content hash trusted | Read-only; correlation preserved | Version unavailable => WF-PUBLIC-020 | `FR-SURVEY-LC-002`-`007`; TH-TMP-005, TH-ID-006; I/E |
| WF-PUBLIC-006 Submit normal response | P; Responses/Abuse/Audit/Integrations | Exact typed answers, no <=3, no contact; backend authoritative | Atomic response+answers+snapshot+idempotency+safe outboxes | Any write failure rolls back; retry key returns prior result | `FR-RESP-*`; TH-TMP-001, TH-ABUSE-004; U/I/E/S |
| WF-PUBLIC-007 Submit low-rated response | P; Responses/Cases/Audit | Any rating <=3; one response-level structured reason and free text; all triggers | Atomic response+case+triggers+AE/outboxes; DE accepted/case created | Validation failure no write; DB failure full rollback | `FR-LOW-*`, `FR-CASE-005`; TH-TMP-001, TH-REP-003; U/I/E |
| WF-PUBLIC-008 Display structured reason | P; PublicSurvey | Exact translated/versioned single-choice taxonomy including Other | Presentation only; selected option validated at submit | Missing/unknown option => validation error | `FR-LOW-009`; TH-TMP-005; U/E |
| WF-PUBLIC-009 Display free-text explanation | P; PublicSurvey | Conditional managed field when any rating <=3; accessible announcement | Presentation only; backend rule duplicated for usability | Preserve answers and focus error; localized message | `FR-LOW-002`-`005`; TH-TMP-006; U/E/accessibility |
| WF-PUBLIC-010 Reject missing low-rating reason | P; Responses | Backend detects absent text or choice | No business Tx; safe validation telemetry only | `LOW_RATING_REASON_REQUIRED`; correctable, no data loss | `FR-LOW-002`-`004`,`009`; TH-TMP-001; U/I/E |
| WF-PUBLIC-011 Reject short reason | P; Responses | NFC, trim/collapse for count; >=4 words, >=20 chars, <=1000; original retained only if accepted | No write; idempotency not consumed as success | Localized field error without echoing text | `FR-LOW-003`-`005`; TH-DOS-003, TH-TMP-006; U/I/E/S |
| WF-PUBLIC-012 Valid contact request | P; Responses/ContactRequests | Explicit unchecked request, follow-up purpose, consent evidence, valid phone | Same acceptance Tx; ContactRequested safe event | Any consent/encryption failure rolls back whole submission | `FR-PATIENT-008`, `SEC-DATA-004`-`009`; TH-PRIV-001; I/E/S |
| WF-PUBLIC-013 Normalize/encrypt phone | P; ContactRequests/KV | Normalize to E.164 then authenticated encryption with context/key version | Same Tx; plaintext never persisted; AE excludes value | Normalization => field error; KV/encryption => rollback/retry safe | `SEC-DATA-004`-`009`; TH-ID-003, TH-TMP-008; U/I/S |
| WF-PUBLIC-014 Submit without contact | P; Responses | Contact control false; phone field prohibited/ignored only by explicit validation policy | Response Tx has no phone/contact-use record beyond approved evidence rule | Validation rejects contradictory phone input safely | `FR-PATIENT-008`; TH-PRIV-001; U/I/E |
| WF-PUBLIC-015 Idempotent retry | P; Responses | Same key and canonical digest | Return same opaque completion; no duplicate response/case/events | Retry after network uncertainty safe | `FR-RESP-005`; TH-ABUSE-004, TH-REP-003; I/E/S |
| WF-PUBLIC-016 Idempotency conflict | P; Responses | Same key, different digest | No mutation; safe conflict evidence | `IDEMPOTENCY_CONFLICT`; start fresh attempt | `SEC-DATA-014`; TH-ABUSE-004; U/I/S |
| WF-PUBLIC-017 Suspicious duplicate | P; AbusePrevention/Responses | Compare minimized content pattern, timing, session/source; never IP alone | Signal record; accepted response only if policy permits | Elevate/CAPTCHA/block; generic error; recovery window DEC-025 | `SEC-DATA-014`-`015`; TH-ABUSE-001,004; I/E/S |
| WF-PUBLIC-018 Risk-triggered CAPTCHA | P; AbusePrevention/provider | Only SUSPICIOUS; accessible alternative; provider input untrusted | Proof bound to session/nonce; no patient content | Provider unavailable follows fail-safe policy question; localized recovery | `SEC-DATA-014`; TH-ABUSE-005, TH-DOS-005; C/E/S |
| WF-PUBLIC-019 Localized thank-you | P; PublicSurvey | Valid opaque completion capability and selected locale | Read-only; non-cacheable as needed | Unknown reference => generic unavailable | `FR-PATIENT-006`-`007`; TH-ID-006; E/S |
| WF-PUBLIC-020 Version unavailable mid-session | P; PublicSurvey/Publication | Revalidate active availability at acceptance; never switch version silently | No response write; session may be terminal | `SURVEY_VERSION_UNAVAILABLE`; restart from QR; no internal detail | `FR-RESP-001`-`002`; TH-TMP-005, TH-REP-003; I/E |

## Survey administration workflow catalog

All rows use authenticated SA, `survey.*` or `qr_source.manage`, Global scope, explicit-deny precedence, version preconditions, success/denial audit, and STAFF_MUTATE limits. Draft changes are retryable only with idempotency/version protection. Draft/lifecycle/QR inventory data is INTERNAL or CONFIDENTIAL; published patient content becomes PUBLIC while integrity remains controlled.

| ID / workflow | Sequence and invariants | Transaction/evidence/failure | Trace / threats / tests |
| --- | --- | --- | --- |
| WF-ADMIN-001 Create template | Surveys validates category/name/languages | Template+initial evidence Tx; duplicate key idempotent; audit | `FR-SURVEY-001`-`004`; TH-EOP-001, TH-REP-001; U/I/E/S |
| WF-ADMIN-002 Create initial draft | Enforce at most one editable draft | Draft graph Tx; conflict rolls back | `FR-SURVEY-006`,`FR-SURVEY-LC-001`; TH-TMP-005; U/I |
| WF-ADMIN-003 Add rating questions | Type/order/range/required rules validated | Draft version optimistic concurrency; audit | `FR-SURVEY-002`-`003`; TH-TMP-005; U/I/E |
| WF-ADMIN-004 Add structured choices | Exact question/version, codes, translations, one Other | Atomic option/taxonomy edit; no published mutation | `FR-LOW-009`; TH-TMP-005; U/I |
| WF-ADMIN-005 Add TR/AR/EN translations | Locale allowlist, managed messages, RTL metadata | Draft edit Tx; completeness not falsely approved | `NFR-I18N-*`; TH-TMP-006; U/I/E |
| WF-ADMIN-006 Preview draft | Authorized non-public preview visibly marked draft | Read-only; no publication/event | `FR-SURVEY-LC-001`-`003`; TH-ID-005; E/S |
| WF-ADMIN-007 Validate publication readiness | Schema/order/rules/translations/content-hash checks; DEC-031 gate | Read-only validation result; no false success | `FR-SURVEY-LC-006`-`007`; TH-TMP-005; U/I |
| WF-ADMIN-008 Publish version | Freeze content, one active version, publication evidence | Version+record+AE+SurveyVersionPublished atomic; conflict rollback | `FR-SURVEY-LC-002`-`007`; TH-EOP-001, TH-REP-001; I/E/S |
| WF-ADMIN-009 Draft from published | Copy immutable snapshot into new draft | New draft Tx; source untouched; idempotent request | `FR-SURVEY-LC-003`; TH-TMP-005; I |
| WF-ADMIN-010 Withdraw active | Prospective withdrawal with expected version/reason | State+record+AE/event atomic; prior responses unchanged | `FR-SURVEY-006`; TH-REP-001; I/E |
| WF-ADMIN-011 Rollback via new version | Copy older version to draft, validate, publish new number/hash | Never reactivate/mutate old version; same publish Tx | `FR-SURVEY-006`,`FR-SURVEY-LC-*`; TH-TMP-005; I/E |
| WF-ADMIN-012 Create QR source | Generate opaque code and inactive/valid inventory record | Source+code evidence+AE atomic; collision retry DEC-025 | `FR-QR-001`-`008`; TH-ABUSE-002; I/S |
| WF-ADMIN-013 Assign QR context | Validate department/unit/floor/location/template and effective interval | Assignment+activation+AE/event atomic | `FR-QR-004`-`010`; TH-TMP-003; I/E |
| WF-ADMIN-014 Relink prospectively | Close prior interval, add future assignment; material move may require rotation | One Tx; no historical rewrite; version conflict safe | `FR-QR-008`-`011`; TH-TMP-003, TH-REP-001; I/E/S |
| WF-ADMIN-015 Deactivate QR | Prospective effective state/reason | State+AE/event atomic; public error generic | `FR-QR-008`-`010`; TH-ABUSE-002; I/E |
| WF-ADMIN-016 Rotate compromised code | Retire old code and generate new; old never resolves active | Rotation evidence+AE/event atomic; collision retry bounded | `FR-QR-011`-`012`; TH-TMP-003, TH-ABUSE-002; I/S |
| WF-ADMIN-017 Resolve historical assignment | Authorized query uses response snapshot/effective history, not current relation | Read-only scope-aware; audit denial | `FR-ORG-005`,`FR-QR-009`; TH-ID-002; I/E/S |

## Staff identity and authorization workflow catalog

All rows cross S->IdP/Web/API and may read policy projections. Sessions are CONFIDENTIAL; assignments/denies/doctor eligibility are RESTRICTED_SENSITIVE. Denials emit safe AE; no mutable claim authorizes.

| ID / workflow | Sequence, validation, authorization/scope | Session/transaction/evidence/failure | Trace / threats / tests |
| --- | --- | --- | --- |
| WF-AUTH-001 First Entra sign-in | Validate issuer/signature/audience/nonce/tenant; resolve immutable subject | JIT link in Tx; AE success/failure; no session on failure | `SEC-AUTH-002`-`003`; TH-SPF-001,002; C/E/S |
| WF-AUTH-002 Tenant restriction | Exact configured tenant before user lookup | Reject generically; AE safe issuer/tenant category | `SEC-AUTH-003`; TH-SPF-002; U/C/S |
| WF-AUTH-003 JIT provisioning | Unique tenant+object ID; create/link active internal user only under approved policy | User/link+AE atomic; concurrent retry resolves one user | `SEC-AUTH-003`,`012`; TH-SPF-001, TH-REP-001; I/S |
| WF-AUTH-004 Subsequent SSO | Revalidate identity, internal status, then local session | Session rotation; tokens not logged | `SEC-AUTH-002`; TH-SPF-003,004; E/S |
| WF-AUTH-005 Disabled user rejection | Active internal user checked every request/authoritative refresh | Revoke/deny session; AE; safe 403/401 | `SEC-AUTH-012`; TH-EOP-004; I/E/S |
| WF-AUTH-006 Unauthorized tenant | Stop before JIT or resource lookup | No user/session mutation; AE safe denial | `SEC-AUTH-003`; TH-SPF-002, TH-ID-006; C/S |
| WF-AUTH-007 Active assignments | Load effective non-expired, non-revoked grants; combine only scoped grants | Read policy; safe deny AE; cache bounded/invalidation | `SEC-AUTH-008`-`009`; TH-EOP-002,005; U/I/S |
| WF-AUTH-008 Explicit deny | Match permission/scope deny before grant result | Deny overrides; AE reason code | `SEC-AUTH-008`-`009`; TH-EOP-003; U/I/S |
| WF-AUTH-009 Expired temporary assignment | Compare authoritative UTC interval | Deny immediately; no stale cache; AE | `SEC-AUTH-009`; TH-EOP-005; U/I/S |
| WF-AUTH-010 Immediate revocation | Commit revoke+AE, invalidate projection/session privilege | Subsequent operation denied; in-flight mutation rechecks at command boundary | `SEC-AUTH-009`; TH-EOP-004; I/E/S |
| WF-AUTH-011 Cross-department denial | Permission plus requested resource snapshot intersected with scope | Authorization-safe lookup; `DATA_SCOPE_FORBIDDEN`; AE | `SEC-AUTH-004`-`009`; TH-EOP-006,007; I/E/S |
| WF-AUTH-012 Doctor eligibility | Require `doctor_response.read`, authorized medical scope, independent eligibility | Missing any factor denies and redacts; AE | `FR-ACTOR-009`-`011`; TH-EOP-008; U/I/E/S |
| WF-AUTH-013 Step-up sensitive operation | Required action challenges/rechecks authentication strength | No mutation until fresh strength; AE attempt/outcome | `SEC-AUTH-010`; TH-SPF-003, TH-EOP-001; C/E/S; DEC-017 |
| WF-AUTH-014 Sign out/revoke session | Rotate/revoke local session and clear secure cookie | Idempotent; AE sign-out; no token in logs | `SEC-AUTH-002`,`012`; TH-SPF-003,004; I/E/S |
| WF-AUTH-015 Re-evaluate after privilege change | Assignment/deny/eligibility event invalidates authorization projection | Authoritative check before next protected effect; safe denial | `SEC-AUTH-009`,`012`; TH-EOP-004,005; I/S |

## Case-management workflow catalog

All case commands require authenticated staff, exact granular permission, object scope, deny precedence, doctor eligibility when applicable, expected version, and safe AE. Case content and mutations are RESTRICTED_SENSITIVE.

| ID / workflow | Sequence/state/evidence | Transaction/idempotency/failure/user behavior | Trace / threats / tests |
| --- | --- | --- | --- |
| WF-CASE-001 Create one case | Within low-rating acceptance; unique response FK | Atomic response/case; retry returns same case; rollback all | `FR-LOW-006`-`008`; TH-REP-003; U/I |
| WF-CASE-002 Store all triggers | Each <=3 rating answer from origin response linked | Same Tx; constraint failure rolls back | `FR-LOW-008`; TH-TMP-002; U/I |
| WF-CASE-003 Lowest-rating priority | min trigger: 3 MEDIUM, 2 HIGH, 1 CRITICAL | Deterministic domain rule; no partial override | `FR-LOW-007`-`008`; TH-TMP-002; U |
| WF-CASE-004 Display new case | Scope-aware list/indicator; doctor detail separately gated | Read-only; denial AE; no cross-scope count leakage | `FR-NOTIFY-001`,`SEC-AUTH-*`; TH-ID-002, TH-EOP-008; I/E/S |
| WF-CASE-005 Assign case | Validate assignee authorization; assignment not status | CaseAssignment+CA+AE+event atomic; idem/version | `FR-CASE-003`-`004`,`008`; TH-EOP-007; I/E |
| WF-CASE-006 NEW->IN_REVIEW | Approved permission/scope and expected state | State+CA+AE/event atomic; conflict safe | `FR-CASE-006`,`009`; TH-TMP-002; U/I/E |
| WF-CASE-007 ->CONTACT_PENDING | Only from IN_REVIEW when contact requested/active | Atomic; invalid state returns authorized safe error | `FR-CASE-006`; TH-PRIV-001; U/I |
| WF-CASE-008 ->CONTACTED | Authorized contact outcome required | State+contact CA+AE/event; withdrawn contact blocks use | `FR-CASE-006`,`SEC-DATA-009`; TH-PRIV-001; U/I |
| WF-CASE-009 Resolve | From IN_REVIEW or CONTACTED under lifecycle | resolved_at+CA+AE+CaseResolved atomic | `FR-CASE-006`,`009`; TH-REP-002; U/I |
| WF-CASE-010 Close with summary | Only RESOLVED; non-empty bounded resolution summary | closed_at+CA+AE+CaseClosed atomic; failure rollback | `FR-CASE-010`; TH-TMP-002; U/I/E |
| WF-CASE-011 Reopen with reason | CLOSED->REOPENED; mandatory bounded reason | CA+AE+event atomic; conflict/invalid safe | `FR-CASE-006`,`010`; TH-REP-002; U/I/E |
| WF-CASE-012 Add internal note | `case.add_internal_note`, object scope; sanitize/display encode | Append note-backed CA; never overwrite history; idem/version | `FR-CASE-003`-`004`; TH-TMP-006, TH-ID-002; U/I/E/S |
| WF-CASE-013 Classify complaint | Separate explicit permission DQ-001; never automatic | Classification+CA+AE atomic; scope denial safe | `FR-CASE-007`,`009`; TH-EOP-001; I/E/S |
| WF-CASE-014 Correct/unclassify | Governed inverse action with reason; history preserved | Append new classification/CA/AE, never delete | `FR-CASE-007`; TH-REP-002; I/E |
| WF-CASE-015 Preserve activity | Every creation/assignment/note/contact/transition/classification appends | Application cannot update/delete; retention DEC-021 | `FR-CASE-003`-`004`; TH-TMP-007, TH-REP-002; I/S |
| WF-CASE-016 Reject invalid transition | Check current state and allowed edge before mutation | No write; authorized `INVALID_STATE_TRANSITION`; AE denial as required | `FR-CASE-006`,`010`; TH-TMP-002; U/I/E |
| WF-CASE-017 Reject out-of-scope action | Policy before object content/change | No business write; safe scope denial AE | `SEC-AUTH-004`-`009`; TH-EOP-006,007; I/E/S |

## Sensitive-data workflow catalog

All rows cross the authenticated staff API, authorization policy, ContactRequests and—only after permit—Key Vault. Phone/contact values and consent evidence are RESTRICTED_SENSITIVE; failures never reveal value existence or cryptographic detail.

| ID / workflow | Security/sequence | Transaction/evidence/failure | Trace / threats / tests |
| --- | --- | --- | --- |
| WF-DATA-001 Display masked phone | `phone.masked_read`+object scope; approved mask only | Read-only; denial AE; no cache/export by default | `SEC-DATA-007`; TH-ID-003; U/I/E/S |
| WF-DATA-002 Request decryption | Purpose and case reference; consent/use state | Unique correlation; no plaintext replay | `SEC-DATA-008`-`009`; TH-EOP-009; I/E/S |
| WF-DATA-003 Check permission | Explicit eligible `phone.decrypt`; deny precedence | Safe AE every attempt/outcome | `SEC-DATA-008`; TH-EOP-009; U/I |
| WF-DATA-004 Check scope | Object belongs to authorized historical scope | No decrypt before scope permit | `SEC-AUTH-008`; TH-EOP-006,009; I/S |
| WF-DATA-005 Require step-up | Authentication strength fresh enough for operation; duration DEC-017 | Challenge before KV; denial AE | `SEC-AUTH-010`; TH-SPF-003; C/E/S |
| WF-DATA-006 Decrypt temporary display | Validate ciphertext/context/key version; KV operation; bounded memory/non-cacheable response | AE without value; zero/discard references promptly; safe crypto error | `SEC-DATA-005`-`008`; TH-ID-003, TH-TMP-008; I/E/S |
| WF-DATA-007 Audit success | Audit action/actor/target/scope/strength/outcome only | Transactionally append attempt/outcome; no phone/ciphertext | `SEC-AUDIT-001`-`003`; TH-TMP-007; I/S |
| WF-DATA-008 Reject unauthorized phone access | Any missing permission/scope/step-up/active user denies | No KV call/plaintext; AE denial; generic staff error | `SEC-DATA-008`; TH-EOP-009; I/E/S |
| WF-DATA-009 Consent withdrawal | Authorized privacy/contact action records immutable withdrawal | Request state+evidence+AE/event atomic; idempotent | `SEC-DATA-009`-`012`; TH-PRIV-001; I/E |
| WF-DATA-010 Prevent future contact | Every contact/decrypt-use workflow checks active purpose/withdrawal | Deny use; safe AE; no deletion assumption | `SEC-DATA-009`; TH-PRIV-001; U/I/S |
| WF-DATA-011 Future disposition state | Only approved DEC-021 workflow may delete/anonymize encrypted value; legal hold checked | State machine/audit/purge evidence; no duration invented | `SEC-DATA-011`-`012`; TH-PRIV-002, TH-ID-008; I/S; DEC-021 |

## Reporting and Worker workflow catalog

All report workflows store UTC, calculate calendar periods in Europe/Istanbul, apply authorization and doctor eligibility before aggregation, use approved metric versions, and classify artifacts at the highest included data class.

| ID / workflow | Sequence/control | Idempotency/evidence/failure | Trace / threats / tests |
| --- | --- | --- | --- |
| WF-REPORT-001 Daily report | Claim scheduled run; fixed local day; approved metrics/scopes | Unique definition+period+scope; snapshot/event/audit | `FR-REPORT-001`-`005`; TH-DOS-004, TH-ID-004; U/I/E |
| WF-REPORT-002 Monthly report | Fixed local month and prior-period comparison | Same; no duplicate run | `FR-REPORT-001`-`005`; TH-DOS-004; U/I |
| WF-REPORT-003 Istanbul boundaries | Convert local calendar boundary to UTC instants; DST/tz database rules | Deterministic period identity; null denominators | `FR-REPORT-005`; TH-TMP-009; U/I |
| WF-REPORT-004 Department summaries | Per-recipient authorized department/non-doctor scope | Scope before aggregation; no patient email detail | `FR-REPORT-002`-`006`; TH-ID-004; I/E/S |
| WF-REPORT-005 Management comparisons | Only simultaneously authorized dimensions; doctor eligibility | Read/snapshot audited as required | `FR-REPORT-003`-`005`; TH-EOP-008, TH-ID-004; I/E/S |
| WF-REPORT-006 Excel export | Approved columns/format; neutralize formula cells | Request idem; artifact audit; failure terminal/retry by stage | `FR-REPORT-008`-`010`; TH-TMP-010, TH-ID-005; C/E/S |
| WF-REPORT-007 PDF export | Safe renderer/input, bounded resources, RTL rules DEC-031 | Request idem; artifact audit | `FR-REPORT-009`; TH-TMP-011, TH-DOS-004; C/E/S |
| WF-REPORT-008 Scope before generation | Re-evaluate requester scope and doctor eligibility before selection | Deny with no artifact/rows; AE | `SEC-AUTH-004`-`009`; TH-EOP-006,008; I/S |
| WF-REPORT-009 Store generated report | Stage Blob, verify hash/classification, atomically mark ready | No ready reference on Blob failure; retry finalize idempotently | `FR-REPORT-011`; TH-ID-005, TH-TMP-012; I/S; DEC-030 |
| WF-REPORT-010 Summary email | Recipient policy/scope DEC-018; only counts/status and secure link | Delivery attempt; no sensitive detail; safe provider error | `FR-NOTIFY-003`-`006`; TH-ID-007; C/E/S |
| WF-REPORT-011 Retry delivery | Persist attempt/next eligibility; idempotent provider key where supported | Original snapshot unchanged; policy DEC-019 | `FR-NOTIFY-007`; TH-REP-004; I/C |
| WF-REPORT-012 Terminal failure | Exhausted/non-retryable => terminal state and alert | Preserve artifact/run; manual action authorized | `NFR-AVAIL-002`; TH-DOS-004, TH-REP-004; I/S; DEC-019 |
| WF-REPORT-013 Manual rerun | Explicit permission DQ refinement; new run references source run/reason | New idempotency key/snapshot; AE; no overwrite | `FR-REPORT-001`; TH-EOP-001, TH-DOS-004; I/E/S |
| WF-REPORT-014 Prevent duplicate job | Lease plus unique run identity; lease expiry/reclaim | Concurrent loser exits safely; telemetry | `FR-NOTIFY-007`; TH-REP-004; I/concurrency |
| WF-REPORT-015 Worker restart recovery | Reclaim expired lease; inspect persisted stage; resume safe step | No duplicate snapshot/delivery; correlation retained | `NFR-AVAIL-002`; TH-REP-004; I/recovery |

## Audit and outbox workflow catalog

Audit and outbox records are CONFIDENTIAL by default and inherit a higher payload classification where allowed. They cross module->PostgreSQL and Worker->approved-consumer boundaries; safe schema allowlists apply before append and delivery.

| ID / workflow | Sequence/transaction | Idempotency/failure/evidence | Trace / threats / tests |
| --- | --- | --- | --- |
| WF-AUDIT-001 Transactional AuditEvent | Protected command supplies schema-checked safe envelope | Business change+AE+AuditOutbox same Tx; failure rolls back | `SEC-AUDIT-001`-`004`; TH-TMP-007; I/S |
| WF-AUDIT-002 Transactional integration event | Producer owns versioned safe payload | Business change+event same Tx; no post-commit enrichment | `FR-INT-003`-`006`; TH-TMP-013; I/C |
| WF-AUDIT-003 Atomic response/case/audit/outboxes | Acceptance orchestrator writes all invariants | Any constraint/append failure rolls back all; same idem key | `FR-RESP-005`-`006`; TH-REP-003; I/fault injection |
| WF-AUDIT-004 Idempotent delivery | Claim lease; deliver eventId; consumer deduplicates with effect | Duplicate is success; append attempt | `FR-INT-004`-`006`; TH-TMP-013; I/C/S |
| WF-AUDIT-005 Failed delivery retry | Safe error code and next eligible time | Event meaning immutable; policy DEC-019 | `NFR-AVAIL-002`; TH-REP-004; I |
| WF-AUDIT-006 Terminal failure | Unsupported version/non-retryable/exhausted policy | Terminal delivery state + alert; original preserved | `FR-INT-006`; TH-DOS-004; I/S |
| WF-AUDIT-007 Prevent replay effects | Consumer stores eventId atomically with business effect | Replay returns prior outcome; no duplicate notification/case | `FR-INT-006`; TH-TMP-013; I/C/S |
| WF-AUDIT-008 Preserve request/correlation | Generate/validate bounded safe IDs at ingress; propagate across records | Never use session/token as ID; maintain causation | `SEC-AUDIT-003`-`004`; TH-REP-001; U/I |
| WF-AUDIT-009 Separate CA and AE | Case command writes business timeline and security envelope with shared correlation, different payloads | Both atomic where required; neither duplicates sensitive content | `SEC-AUDIT-004`,`FR-CASE-009`; TH-TMP-007; I |
| WF-AUDIT-010 Reject sensitive metadata | Schema allowlist and prohibited-field tests at append/telemetry boundary | Reject unsafe event; protected command rolls back if required audit cannot append | `SEC-AUDIT-002`-`003`,`SEC-DATA-013`; TH-ID-001,003; U/I/S |

## Workflow completeness rule

The catalogs above define 105 unique workflows. Each row inherits the cross-workflow rules and category preamble; together they specify the required authentication, authorization, scope, transaction, idempotency, audit/activity/event, failure, rollback, retry, user-visible, error, classification, traceability, threat, and test behavior. Production values remain DEC-017 through DEC-031 as applicable.
