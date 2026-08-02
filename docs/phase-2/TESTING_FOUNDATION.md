# Testing Foundation

Vitest provides one deterministic root test runner and V8 coverage report. jsdom and Testing Library cover accessible React behavior; supertest exercises NestJS request behavior in memory; database and Worker lifecycle tests use typed doubles rather than external or production services.

Phase 2A coverage includes:

- web localized headings for Turkish, Arabic, and English, document RTL for Arabic, and database-independent health;
- API liveness/readiness, correlation IDs, global validation, safe unavailable behavior, and safe unknown routes;
- Worker configuration, module bootstrap, database injection, and shutdown lifecycle;
- environment schemas, locale/direction/fallbacks, security redaction and identifiers, database readiness, and accessible UI primitives.

Tests use synthetic values only. No test is disabled, focused with `.only`, dependent on network order, or connected to production. Coverage is evidence of executed foundation behavior, not a claim of production or business-feature completeness.
