# Interaction and State Catalog - Version 1

## Use

These reusable states apply across patient and staff screens. Visual intent never relies on color alone. Messages are managed/localized where patient-facing. Audit behavior records safe metadata only. `N/A` means no API error is expected for a purely local interaction state.

| State ID / state | Visual and message intent | Accessible behavior | Allowed / prohibited / retry | Audit; API code; workflows / threats |
| --- | --- | --- | --- | --- |
| `UX-ST-001` Default | Normal surface/control and clear label/help | Semantic role/name/value | Allow normal authorized action; no implied selection | No audit; N/A; all workflows |
| `UX-ST-002` Hover | Subtle pointer affordance, meaning unchanged | Never required to discover content | Allow pointer preview; prohibit hover-only action/help | No audit; N/A |
| `UX-ST-003` Focus | Strong unclipped focus ring | Programmatic focus in logical order | Allow keyboard action; prohibit focus removal/trap | No audit; N/A; `NFR-ACCESS-*` |
| `UX-ST-004` Active | Pressed/engaged feedback | Expose pressed state when persistent | Allow one action; prohibit duplicate effect | Audit only if command succeeds/fails; N/A |
| `UX-ST-005` Selected | Text/icon/shape plus selected styling | Announce selected/value | Allow change where permitted; no color-only meaning | No audit for local choice; submit audit per workflow |
| `UX-ST-006` Disabled | Low-emphasis control with reason nearby when useful | Native disabled semantics; not focusable unless explanation requires pattern | No action/retry; never use disabled to replace authorization message | No audit; N/A |
| `UX-ST-007` Read-only | Readable value with explicit read-only label | Value remains navigable/readable | Copy only if safe; prohibit mutation | No audit unless sensitive view; N/A |
| `UX-ST-008` Loading | Skeleton/reserved space and concise status | Polite live announcement once; skeleton hidden | Wait/cancel only if safe; prohibit misleading data/action | Telemetry only; N/A; FS-001/003/019 |
| `UX-ST-009` Skeleton | Shape approximates pending content | Hidden from accessibility tree | No action; replaced by real/empty/error | No audit; N/A |
| `UX-ST-010` Submitting | Primary action busy, stable input | Announce submitting; focus retained | Prevent duplicate effect; retry only after known failure | Outcome audited as required; N/A; WF-PUBLIC-006/007 |
| `UX-ST-011` Success | Confirm completed user goal, next safe action | Focus/announce success once | Allow safe continuation; prohibit exposing IDs on public success | Required command audit; N/A; WF-PUBLIC-019 |
| `UX-ST-012` Informational | Neutral banner/callout | Polite semantics, not forced focus | Dismiss if nonessential; no blocked task | No audit; N/A |
| `UX-ST-013` Warning | Consequence/attention with text+icon | Appropriate status; focus only when task-blocking | Allow review/cancel; prohibit hidden consequence | Audit on resulting command; N/A |
| `UX-ST-014` Validation error | Field/error summary, actionable requirement | Focus summary; linked field errors | Correct and resubmit; preserve safe input; no blind retry | Safe validation telemetry; `VALIDATION_ERROR`; WF-PUBLIC-010/011; TH-TMP-001/006 |
| `UX-ST-015` System error | Calm failure and safe correlation/recovery | Focus heading/banner; status announcement | Retry if classified; prohibit technical detail | Safe failure telemetry/audit as required; stable internal category; FS-001..040 |
| `UX-ST-016` Empty | Authorized query contains no records | Heading/text explain empty state | Allow authorized creation/change period; do not imply hidden data | No audit; N/A |
| `UX-ST-017` No results | Filters returned zero authorized results | Result count/status announced | Clear/change filters; preserve scope; no out-of-scope suggestions | No audit; N/A |
| `UX-ST-018` Forbidden | Generic protected-access denial | Focus page heading; no repeated alert | Back/sign-in/contact admin as approved; prohibit object/scope detail | Denial AE; `FORBIDDEN`/`DATA_SCOPE_FORBIDDEN`; WF-AUTH-005..012; TH-ID-002 |
| `UX-ST-019` Not found | Authorized safe lookup found nothing | Focus heading | Back to authorized list; retry only if stale | Denial/access AE as governed; `RESOURCE_NOT_FOUND`; TH-EOP-007 |
| `UX-ST-020` Unavailable QR | Same calm public message for invalid/expired/rotated/deactivated | Localized heading and retry link | Retry temporary path/rescan; prohibit reason/existence disclosure | Minimized abuse signal; `INVALID_OR_UNAVAILABLE_QR`; WF-PUBLIC-002; TH-ID-006 |
| `UX-ST-021` Version conflict | Staff mutation based on stale version | Focus conflict banner; describe refresh/reapply | Refresh authorized state/reapply; prohibit overwrite | Failed/denied command audit as governed; `VERSION_CONFLICT`; FS-038 |
| `UX-ST-022` Invalid transition | Authorized case state disallows requested edge | Error linked to action/current safe state | Choose allowed action/refresh; prohibit force transition | Denial/failure AE; `INVALID_STATE_TRANSITION`; WF-CASE-016; TH-TMP-002 |
| `UX-ST-023` Concurrent update | Another valid update won | Status plus current version summary | Refresh/reapply safe input; no automatic overwrite | Conflict telemetry/audit; `VERSION_CONFLICT`; FS-038; TH-REP-002 |
| `UX-ST-024` Session expired | Clear protected content and explain sign-in/restart | Focus heading, announce expiry | Staff sign-in with safe return; patient restart QR; prohibit cached plaintext | Session/sign-in AE; `AUTHENTICATION_REQUIRED`; WF-AUTH-014; TH-SPF-003 |
| `UX-ST-025` Anonymous session expired | Patient-safe restart message | Localized heading/focus | Restart QR; no sign-in wording; no old-token retry | Safe signal; stable session-expired public code; FS-005; TH-SPF-004 |
| `UX-ST-026` Step-up required | Trusted reauthentication interruption | Dialog/page labeled; focus managed/returned | Complete/cancel; no mutation before strength | Attempt/outcome AE; `STEP_UP_AUTHENTICATION_REQUIRED`; WF-AUTH-013/WF-DATA-005; TH-EOP-001/009 |
| `UX-ST-027` Offline | Offline banner; no acceptance claim | Announce offline once | Edit locally where safe/reconnect; prohibit “queued” unless contract exists | Client telemetry when reconnected; N/A; FS-002/003 |
| `UX-ST-028` Reconnecting | Progress with connection status | Polite announcement; avoid repetition | Wait/cancel; no duplicate submit | Telemetry only; N/A |
| `UX-ST-029` Retrying | Explicit attempt with retained context | Announce retry | Same idempotency key when required; prohibit changing body under same key | Attempt telemetry/audit per operation; N/A; WF-PUBLIC-015/WF-REPORT-011 |
| `UX-ST-030` Partial delivery | Report ready for some recipients/channels, others failed | Summary identifies safe channel status | Retry failed delivery if authorized; do not resend successes blindly | Delivery attempt/audit; safe provider code; WF-REPORT-010..012; TH-REP-004 |
| `UX-ST-031` Terminal failure | Persistent failed state with escalation path | Focus heading/status | Authorized manual recovery/new run; prohibit infinite retry | AE/alert; stable terminal code; WF-REPORT-012/WF-AUDIT-006; TH-DOS-004 |
| `UX-ST-032` Masked sensitive data | Mask plus “Masked” label | Read masked representation if permitted | Request decrypt only with purpose; prohibit inference/export | Denial audit as applicable; N/A; WF-DATA-001; TH-ID-003 |
| `UX-ST-033` Decrypted sensitive data | Temporary warning region, expiry/close | Announce sensitive temporary state without reading value publicly | View for approved purpose; close; prohibit print/export/cache/persist | Every attempt/outcome AE; N/A; WF-DATA-002..008; TH-EOP-009 |
| `UX-ST-034` Consent withdrawn | Clear use-disabled status and timeline evidence | Status announced; phone use commands unavailable | View governed evidence; prohibit future contact/decrypt use | Withdrawal AE; governed contact state code; WF-DATA-009/010; TH-PRIV-001 |
| `UX-ST-035` Stale data | Timestamp/banner and refresh action | Polite status; no automatic focus unless effect blocked | Refresh; prohibit sensitive mutation/export from stale projection | Telemetry; `VERSION_CONFLICT` if command; FS-025/040 |
| `UX-ST-036` Unsaved changes | Persistent draft banner/leave warning | Screen-reader discoverable; focus confirmation when leaving | Save/discard/cancel navigation; prohibit silent loss | Audit only on save; N/A |
| `UX-ST-037` Publication-readiness failure | Structured checklist with actionable missing items | Summary links to fields/locales | Fix and rerun; prohibit publish | Validation/audit on later publish; `VALIDATION_ERROR`; WF-ADMIN-007; TH-TMP-005 |
| `UX-ST-038` Rate limited | Generic localized delay/retry message | Focus/status, accessible retry guidance | Retry after approved interval; prohibit detection detail | Minimized signal; `RATE_LIMITED`; WF-PUBLIC-017; TH-DOS-001/002 |
| `UX-ST-039` CAPTCHA required | Verification region only for suspicious traffic | Accessible challenge/alternative and focus management | Complete/alternative/retry; prohibit normal-traffic challenge | Minimized challenge outcome; governed challenge code; WF-PUBLIC-018; TH-ABUSE-005 |
| `UX-ST-040` CAPTCHA unavailable | Provider failure, no misleading success | Accessible status and alternative/retry | Approved degraded/retry path only; prohibit assumed pass | Provider telemetry/alert; governed unavailable code; FS-033; TH-DOS-005 |
| `UX-ST-041` Duplicate detected | Explain safe verification/retry without accusing patient | Status and next action | Challenge/retry as policy; never silently merge distinct patients | Minimized abuse signal; governed duplicate code; WF-PUBLIC-017; TH-ABUSE-004 |
| `UX-ST-042` Idempotent duplicate success | Same completion as first success | Announce success once | Continue/close; prohibit second response/case | Existing outcome returned, no new AE/event; N/A; WF-PUBLIC-015; TH-REP-003 |
| `UX-ST-043` Idempotency conflict | Same key used with different canonical input | Focus error, explain fresh attempt | Start fresh key/session; prohibit retrying changed body under old key | Safe conflict signal; `IDEMPOTENCY_CONFLICT`; WF-PUBLIC-016; TH-ABUSE-004 |

## State composition

Only compatible states combine: a control may be focused and selected, or a page may be stale with a disabled export action. Success and terminal failure never coexist for one operation. Decrypted sensitive data cannot coexist with print/export readiness. Forbidden is rendered after protected data is cleared, not over the content it protects.
