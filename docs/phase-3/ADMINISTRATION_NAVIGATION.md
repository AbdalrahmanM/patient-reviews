# Administration Navigation

The shared staff application retains one role-aware application boundary. Phase 3C2 adds an `Identity administration` landmark with overview, internal users, read-only authorization catalog, administrative sessions, and self-service sessions links. Links preserve `tr`, `ar`, or `en`; Arabic inherits document-level `dir="rtl"` and logical CSS properties.

The shell checks `/api/v1/auth/session` for UX routing only. It shows loading, signed-out, no-assignment, no-access, and network states, while each protected API call independently enforces backend authorization. No permission, role, or authentication-strength claim is stored in a client cookie, Web Storage, or URL.

The navigation is a persistent sidebar where space permits and a wrapping compact list on smaller screens. A skip link precedes the header, navigation has an accessible name, the main landmark is programmatically focusable, and all links keep visible focus.
