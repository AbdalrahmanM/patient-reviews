# Architecture Decision Records

## Purpose

Use Architecture Decision Records (ADRs) for durable choices that affect the system structure, technology stack, module boundaries, data ownership, security model, integration contracts, deployment topology, or cross-cutting engineering conventions.

The primary architecture source and governed baseline remain in force unless an ADR explicitly changes them and the project owner approves that change.

## Status vocabulary

- **Proposed**: under review; not authorized for implementation.
- **Approved**: accepted by the project owner and effective from the recorded date.
- **Rejected**: considered but not accepted.
- **Superseded**: replaced by a later approved ADR.
- **Deprecated**: retained for history but no longer recommended for new work.

## File naming

Use sequential names such as:

`0001-short-decision-title.md`

Never reuse a number. Supersede an ADR instead of rewriting its historical decision.

## Required template

```markdown
# ADR-NNNN: Decision title

- Status: Proposed
- Date: YYYY-MM-DD
- Owner: [DECISION REQUIRED]
- Related requirements: R-...
- Related open questions: OQ-...

## Context

State the source requirement, constraints, problem, and forces.

## Options considered

Describe viable options and their tradeoffs.

## Decision

[DECISION REQUIRED] until project-owner approval is recorded.

## Consequences

Record positive, negative, security, privacy, operational, migration, and testing consequences.

## Approval

- Approved by: [DECISION REQUIRED]
- Approval date: [DECISION REQUIRED]
- Evidence/reference: [DECISION REQUIRED]
```

## Process

1. Create an ADR as Proposed and link its requirements/open questions.
2. Do not implement a proposed architecture change as though it were approved.
3. Record project-owner approval or rejection.
4. Update the decision log, traceability matrix, affected Phase 0 documents, project status, and changelog.
5. Preserve superseded/rejected ADRs as project history.

## Candidate ADRs after Phase 0 approval

The following are recommendations for future records, not approved decisions:

- Module boundaries and dependency rules.
- Entra identity, session, and authorization architecture.
- Survey-versioning and publication state model.
- Follow-up-case state model.
- Application-level phone encryption and key rotation.
- Integration-outbox delivery contract.
- Azure network and environment topology.
- Reporting metric and snapshot architecture.
- Retention, anonymization, and purge architecture.
