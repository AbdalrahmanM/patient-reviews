# Response Domain Model

`SurveyResponse` is the accepted anonymous aggregate root. Its opaque UUID public reference is distinct from its internal UUID. It pins `SurveyVersion`, `QrSource`, and `QrSourceBinding`, records locale and server receipt time, and stores SHA-256 idempotency/payload evidence.

`SurveyResponseAnswer` belongs to one response and immutable question. Exactly one typed value is present: integer rating, normalized bounded text, or selected option relation. One answer per response/question is enforced. No patient identity or contact field exists.
