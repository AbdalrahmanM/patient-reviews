# Phase 5B Case Domain Model

**Source requirement:** one accepted response containing any rating `<=3` creates one `FollowUpCase` atomically. The lowest triggering rating maps to `MEDIUM`, `HIGH`, or `CRITICAL`; every triggering answer is referenced without copying free text.

The aggregate uses an internal UUID, opaque administration reference, unique response relation, immutable trigger joins, category, immutable routing snapshot, lifecycle timestamps, optional governed assignee, and optimistic version. `CaseActivity` is append-only. Responses and answers remain immutable.
