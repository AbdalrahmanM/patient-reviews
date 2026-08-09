# Open Questions - Production and Pilot Gates

## Status

All 15 former coding blockers were approved by the project owner on 2026-08-01 and are recorded in `docs/DECISION_LOG.md`. No coding blocker remains open.

Phase 1 design questions DQ-013, DQ-014, and DQ-015 were resolved by the project owner on 2026-08-01 as DL-059 through DL-061. They are not open production questions. Final logo, brand-color, photography, and typography assets remain non-blocking implementation inputs.

Open canonical decisions:

- `REQUIRED_BEFORE_PRODUCTION`: 14
- `BLOCKER_BEFORE_CODING`: 0
- `DEFERRED_POST_V1`: DEC-033, tracked as a scope boundary rather than an open Version 1 question

## Remaining production and pilot questions

| Original ID | Canonical decision | Gate | Open topic |
| --- | --- | --- | --- |
| OQ-017 / OQ-018 | DEC-017 | Production | Conditional Access, MFA/session duration, revocation, privileged activation, break-glass |
| OQ-019 | DEC-018 | Production | Phase 5B recipient/scope, timezone and cutoff resolved by DL-062; production email service/sender/addresses remain open |
| OQ-020 | DEC-019 | Production | Phase 5B deterministic idempotency resolved by DL-062; production retries, missed-run recovery, escalation and bounce handling remain open |
| OQ-021 | DEC-020 | Production | Large-export threshold and artifact/download controls |
| OQ-022 | DEC-021 | Production | Retention, disposition, legal hold, backups, purge evidence |
| OQ-024 | DEC-023 | Production | Phone cryptography and key lifecycle |
| OQ-026 | DEC-025 | Production | QR entropy/collisions and public-survey abuse/duplicate-control parameters |
| OQ-027 | DEC-026 | Production | Azure region, environment placement, tiers, scaling, budget |
| OQ-028 | DEC-027 | Production | Network/ingress/DNS/certificate/egress topology |
| OQ-029 | DEC-028 | Production | Availability, RPO/RTO, backup/restore, disaster recovery |
| OQ-030 | DEC-029 | Production | Operational RACI, incidents, deployment, migrations, rollback, support |
| OQ-031 | DEC-030 | Production | Report-snapshot and artifact lifecycle |
| OQ-032 | DEC-031 | Production | Translation approval, fallback/completeness, RTL/accessibility/print gates |
| OQ-033 | DEC-032 | Pilot | Pilot locations/users/duration/criteria/go-no-go owner |

No recommendation or placeholder value for these items is approved. Phase 0 approval clears system design, not production or pilot launch.

## Closed legacy mapping

OQ-001 through OQ-016, the logical portion of OQ-017, OQ-023, and OQ-025 are closed through DEC-001 through DEC-016, DEC-022, and DEC-024 as applicable. OQ-002/OQ-003 remain one deduplicated role/dashboard decision. This historical mapping does not create duplicate decisions.
