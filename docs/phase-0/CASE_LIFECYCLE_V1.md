# Follow-Up Case Lifecycle - Version 1

## Document control

- Status: Approved logical-design baseline
- Approval date: 2026-08-01
- Governing decisions: DEC-007 and DEC-011

## Case creation

- Each accepted survey response containing at least one rating at or below 3 creates exactly one `FollowUpCase` in the same business transaction as response acceptance.
- Priority is based on the lowest rating in the response: 3 = `MEDIUM`, 2 = `HIGH`, 1 = `CRITICAL`.
- The case retains references to every rating answer that triggered it.
- Contact information and patient comments are not duplicated unnecessarily.
- A follow-up case is not automatically a formal complaint. Complaint classification is a separate governed property and action.

## Statuses

- `NEW`
- `IN_REVIEW`
- `CONTACT_PENDING`
- `CONTACTED`
- `RESOLVED`
- `CLOSED`
- `REOPENED`

Assignment is a case property and activity event, not a lifecycle status.

## Allowed transitions

| From | To | Condition |
| --- | --- | --- |
| `NEW` | `IN_REVIEW` | Authorized review begins |
| `IN_REVIEW` | `CONTACT_PENDING` | Contact was requested |
| `IN_REVIEW` | `RESOLVED` | Contact is unnecessary |
| `CONTACT_PENDING` | `CONTACTED` | Authorized contact outcome is recorded |
| `CONTACTED` | `RESOLVED` | Follow-up work is resolved |
| `RESOLVED` | `CLOSED` | Authorized user supplies a resolution summary |
| `RESOLVED` | `IN_REVIEW` | Additional work is required before closure |
| `CLOSED` | `REOPENED` | Authorized user supplies a mandatory reason |
| `REOPENED` | `IN_REVIEW` | Reopened work begins |

All other transitions are denied unless a later approved decision changes this contract.

## Command and evidence rules

- Every transition requires the applicable permission and authorized data scope.
- Closing requires an authorized user and a resolution summary.
- Reopening requires an authorized user and a mandatory reason.
- Complaint classification requires an authorized user, scope validation, and an audit event.
- Every transition creates an immutable `CaseActivity` record.
- Assignment and reassignment create immutable `CaseActivity` records.
- `CaseActivity` is the business-visible case timeline; `AuditEvent` is the separate security/compliance record.
- One protected command may create both records with different safe payloads and a shared correlation ID.

## Retention boundary

Append-only lifecycle behavior does not approve indefinite identifiable-data retention. Final disposition, legal hold, and deletion/anonymization rules remain open under DEC-021.
