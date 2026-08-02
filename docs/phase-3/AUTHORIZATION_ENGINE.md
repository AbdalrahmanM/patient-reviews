# Phase 3A Authorization Engine

## Central evaluation order

The API authorization service applies one deterministic fail-closed sequence:

1. Require a server-verified internal principal.
2. Require an existing active internal user.
3. Select only active, effective, unexpired, unrevoked assignments.
4. Apply matching explicit denies before grants.
5. Require a canonical permission grant from the same assignment used for scope evaluation.
6. Require that assignment to cover the requested resource scope.
7. For doctor data, require an eligible role and independent active eligibility.
8. Require the declared authentication strength, including `STEP_UP_VERIFIED` where specified.
9. Return a structured allow/deny code and persist required audit evidence.

This ordering prevents role/scope union errors: a permission from one assignment cannot be combined with scope from another. Unknown permissions, absent resource scope, stale assignments, and unresolved state deny by default.

## Scope semantics

Global covers all resources. Organization, department, and unit require exact corresponding resource identifiers. Floor and location are intersections that also require an organizational anchor on the assignment. QR source and object scopes match exact opaque identifiers. No authorization result reveals whether an out-of-scope object exists.

## Policy restrictions

- Super Admin-only administration and survey permissions cannot be delegated to another role.
- `doctor_response.read` is limited to Super Admin, General Manager, or Chief Medical Officer and additionally requires active doctor-data eligibility when the endpoint declares doctor data.
- `phone.decrypt` is never conferred by the role baseline alone; it requires an explicit assignment grant, an eligible role, step-up at the protected boundary, and audit-on-success.

## NestJS boundary

Decorators declare permission, scope expectations, doctor-data sensitivity, minimum strength, and success-audit requirements. `AuthorizationGuard` delegates to the central service and maps decisions to safe external errors. It accepts only a principal established by trusted server middleware/strategy; request headers cannot select an internal user or authentication strength.

Administration methods validate canonical codes, UUIDs, reason codes, scope shape, effective dates, eligible exception grants, and step-up strength before a transactional repository call.
