# Survey Localization

Version 1 declares Turkish (`tr`), Arabic (`ar`), and English (`en`). Survey titles, introductory/completion text, thank-you and low-rating messages, question text/help, rating labels, and option labels are stored as typed locale rows, never as arbitrary JSON.

Publication readiness requires complete patient-facing content for all three declared locales. Missing content produces structured issue codes and never silently falls back. This implementation rule prevents incomplete publication; it does not approve production translations or resolve DEC-031. Native review, final fallback policy, and Arabic RTL/content approval remain owner gates.

The administration API returns text only to authorized staff and never places managed content in URLs, identifiers, audit metadata, or outbox payloads.
