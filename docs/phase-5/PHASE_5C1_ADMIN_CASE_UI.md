# Phase 5C1 Admin Case Operations UI

## Implemented scope

- Routes: `/{tr|ar|en}/staff/cases` and `/{tr|ar|en}/staff/cases/{caseReference}`.
- The queue uses the bounded Case API with only its governed `status`, `priority`, `cursor`, and `limit` parameters.
- Detail presents the safe Case reference, canonical priority/status, category, timestamps, safe scope type, originating response reference, and all triggering question codes/ratings as one Case.
- Lifecycle actions use the existing transition endpoint, expected version, authenticated cookies, and the established CSRF-token exchange. Pending actions are disabled. Stale versions refresh authoritative state and are not retried silently.

## Authorization and privacy boundary

The API remains authoritative for permission, explicit deny, assignment scope, and doctor-data eligibility. The UI does not reproduce RBAC as a security control. Scope database values, patient identity/contact, Prisma identifiers, hashes, audit/outbox data, and security claims are not rendered.

## Localization and accessibility

All Case strings are supplied by TR/AR/EN dictionaries. Arabic content remains RTL. Pages use semantic headings, forms, labels, lists/definition lists, textual priority/status indicators, keyboard-native controls, visible focus inherited from the staff design system, and an `aria-live` mutation result.

## Owner review

The project owner approved the Phase 5C1 UI after manual review of the Turkish and Arabic queues, Case detail, multi-trigger evidence, RTL behavior, priority/status labels, secondary operational references, and read-only mutation-denial behavior. A successful lifecycle mutation was not manually exercised because the approved demo harness has no synthetic session exposing both `case.read` and `case.update_status`. Automated backend transition, HTTP/RBAC/security, CSRF, optimistic-concurrency, safe-denial, pending-lockout, stale-conflict, and focused UI coverage remains passing.

## Deferred

Advanced analytics, charts, reporting, exports, production notification delivery, assignment, internal notes, patient identity/contact, HIS integration, and production deployment remain deferred. Assignment and note UI are absent because Phase 5B exposes neither operation.
