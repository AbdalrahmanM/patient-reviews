# R4 — Bulk Room and QR Provisioning

**Implementation status:** R4 BULK ROOM AND QR PROVISIONING IMPLEMENTED.

Protected Floor-level administration supports preview and atomic confirmation for up to 50 explicit Room display codes. Names are derived as `Oda {code}`, `غرفة {code}`, and `Room {code}`. Immutable machine codes use the normalized Hospital/Building/Floor machine-code path plus Room code. Preview detects duplicate input, Floor display-code conflicts, machine-code conflicts, and invalid/inactive hierarchy without mutation; confirmation repeats validation in a serializable transaction and creates governed contexts, revisions, and audit/outbox evidence all-or-nothing.

Administrators can select active Rooms on one Floor and preview/provision stable Room QR sources atomically. Each QR uses the existing opaque public reference, `/p/{publicSourceReference}`, and independent `QrSourcePlacement`. A published active Survey version is optional and, when selected, is reused across all new QR sources through existing bindings. Existing active/inactive or suspended operational placements block provisioning; retired history does not. Current ownership remains required by the approved placement domain and is never fabricated.

The workflow reuses existing individual SVG/PNG QR viewing and download. Bulk PDF/ZIP packs, SLA, external notifications, HIS, asset management, Azure deployment, and Pilot database operations are not included.
