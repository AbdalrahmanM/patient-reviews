# Open Questions - Legacy Register and Canonical Mapping

## Status

The original register contained 33 questions. They have been reviewed against all Phase 0 decision markers and consolidated in `docs/phase-0/OWNER_DECISION_PACKET.md`. This file preserves the original IDs only for traceability; it is no longer an independent question list.

Canonical status counts:

- `RESOLVED_BY_PROJECT_OWNER`: 3
- `BLOCKER_BEFORE_CODING`: 15
- `REQUIRED_BEFORE_PRODUCTION`: 14
- `DEFERRED_POST_V1`: 1 additional scope decision (`DEC-033`)

| Original ID | Area | Canonical decision | Current status | Disposition |
| --- | --- | --- | --- | --- |
| OQ-001 | Source governance | DEC-001 | BLOCKER_BEFORE_CODING | SRS approval and precedence |
| OQ-002 | Roles | DEC-002 | RESOLVED_BY_PROJECT_OWNER | Canonical role taxonomy |
| OQ-003 | Roles/navigation | DEC-002 | RESOLVED_BY_PROJECT_OWNER | DUPLICATE_OF_OTHER_DECISION; dashboard mapping is part of role taxonomy |
| OQ-004 | Authorization | DEC-003 | BLOCKER_BEFORE_CODING | Permission catalog/default grants |
| OQ-005 | Authorization | DEC-004 | BLOCKER_BEFORE_CODING | Data-scope model |
| OQ-006 | Authorization | DEC-005 | BLOCKER_BEFORE_CODING | Multi-role/deny/temporary access |
| OQ-007 | Low ratings | DEC-006 | RESOLVED_BY_PROJECT_OWNER | One <=3 reason-and-case trigger |
| OQ-008 | Ratings | DEC-007 | BLOCKER_BEFORE_CODING | Rating unit and priority basis |
| OQ-009 | Validation | DEC-008 | BLOCKER_BEFORE_CODING | Minimum-reason semantics |
| OQ-010 | Survey lifecycle | DEC-009 | BLOCKER_BEFORE_CODING | Publication/version states |
| OQ-011 | QR sources | DEC-010 | BLOCKER_BEFORE_CODING | Assignment history/relink lifecycle |
| OQ-012 | Cases | DEC-011 | BLOCKER_BEFORE_CODING | Terminology and state machine |
| OQ-013 | Doctor surveys | DEC-012 | RESOLVED_BY_PROJECT_OWNER | Location-scoped doctor-service experience; no named physician |
| OQ-014 | Contact/privacy | DEC-013 | BLOCKER_BEFORE_CODING | Consent evidence and phone lifecycle |
| OQ-015 | Reporting | DEC-014 | BLOCKER_BEFORE_CODING | Metric dictionary |
| OQ-016 | Reporting | DEC-015 | BLOCKER_BEFORE_CODING | Non-AI dissatisfaction-reason method |
| OQ-017 | Identity | DEC-016 and DEC-017 | BLOCKER_BEFORE_CODING / REQUIRED_BEFORE_PRODUCTION | Split logical model from production controls |
| OQ-018 | Identity | DEC-017 | REQUIRED_BEFORE_PRODUCTION | Production MFA/session/break-glass |
| OQ-019 | Notifications | DEC-018 | REQUIRED_BEFORE_PRODUCTION | Recipients/schedule/email |
| OQ-020 | Jobs | DEC-019 | REQUIRED_BEFORE_PRODUCTION | Reliability/recovery |
| OQ-021 | Exports | DEC-020 | REQUIRED_BEFORE_PRODUCTION | Bulk export controls |
| OQ-022 | Retention | DEC-021 | REQUIRED_BEFORE_PRODUCTION | Schedule/disposition/legal hold |
| OQ-023 | Privacy | DEC-022 | BLOCKER_BEFORE_CODING | Governing framework and logical obligations |
| OQ-024 | Encryption | DEC-023 | REQUIRED_BEFORE_PRODUCTION | Cryptography/key operations |
| OQ-025 | Audit | DEC-024 | BLOCKER_BEFORE_CODING | Minimum schema/integrity; production controls remain gated |
| OQ-026 | Abuse prevention | DEC-025 | REQUIRED_BEFORE_PRODUCTION | Tunable values/providers |
| OQ-027 | Azure | DEC-026 | REQUIRED_BEFORE_PRODUCTION | Region/environment/tier/budget |
| OQ-028 | Networking | DEC-027 | REQUIRED_BEFORE_PRODUCTION | Ingress/private network/DNS/egress |
| OQ-029 | Resilience | DEC-028 | REQUIRED_BEFORE_PRODUCTION | RPO/RTO/availability/restore |
| OQ-030 | Operations | DEC-029 | REQUIRED_BEFORE_PRODUCTION | RACI/incidents/deployment/rollback |
| OQ-031 | Report snapshots | DEC-030 | REQUIRED_BEFORE_PRODUCTION | Snapshot lifecycle |
| OQ-032 | Content | DEC-031 | REQUIRED_BEFORE_PRODUCTION | Translation approval/fallback/RTL gate |
| OQ-033 | Pilot | DEC-032 | REQUIRED_BEFORE_PRODUCTION | Pilot launch/go-no-go |

## Closure rule

An unresolved canonical decision closes only when the project owner supplies the short answer requested in `OWNER_DECISION_PACKET.md` and the dated result is recorded in `docs/DECISION_LOG.md` or an approved ADR. No duplicate legacy ID requires a second answer.
