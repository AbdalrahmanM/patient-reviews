# Low-Rating Processing

Accepted answers are evaluated inside the serializable response-acceptance transaction. Ratings 4–5 create no case. Any rating 1–3 creates exactly one response-owned case, all qualifying answer references, creation activity, audit/outbox evidence, and a privacy-safe `case.created.v1` integration event. Replay returns the prior response and creates no additional case.
