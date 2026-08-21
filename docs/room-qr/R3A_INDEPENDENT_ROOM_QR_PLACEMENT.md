# R3A — Independent Room QR Placement

**Implementation status:** INDEPENDENT ROOM QR PLACEMENT IMPLEMENTED.

`QrSourcePlacement` records the effective governed context of a QR source independently from its optional survey binding. A Room QR may resolve through `/p/{publicSourceReference}` with Facility Issue available while Survey is unavailable. Placement requires an active Room and valid Room → Floor → Building → Hospital ancestry. By owner-approved policy, an effective organizational owner is governed but optional for QR placement and may be assigned later.

Ownerless placement never fabricates Department attribution. Facility Issue and Survey response snapshots retain Hospital, Building, Floor, and Room evidence and include `PRIMARY_OWNER` plus the ownership-assignment reference only when an owner was effective at report/submission time. Department-scoped historical authorization therefore remains conservative when ownership evidence is absent.

Existing `QrSourceBinding` rows remain unchanged and continue to own survey selection and historical `SurveyResponse.qrSourceBindingId` attribution. The additive migration backfills placements only from binding rows that already have `contextId`; it never guesses missing context or changes a public reference. Legacy non-Room survey QR resolution remains binding-based.

One current placement is allowed per QR source and one current placement per governed context. Placement creation uses a Room-scoped PostgreSQL advisory transaction lock, a serializable transaction, optimistic source versioning, and database unique indexes. Retiring a QR source closes its current placement. Existing survey binding commands establish or retain the corresponding placement for backward compatibility.

No bulk provisioning, `RoomQr` table, QR identity change, response rewrite, print pack, notification, HIS, SLA, asset-management, Azure, or Pilot database behavior is included.
