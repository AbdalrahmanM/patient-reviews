# Public Survey Abuse Prevention - Version 1

## Objective and constraints

Layered abuse controls protect availability and data quality without undermining the intended approximately one-minute, accessible patient workflow. Exact entropy, thresholds, windows, cookie duration, CAPTCHA provider/triggers, false-positive handling, and signal retention remain `[DECISION REQUIRED: DEC-025]`.

The system SHALL never block solely because multiple patients share an IP address, SHALL not use aggressive persistent device fingerprinting, and SHALL not show CAPTCHA to normal traffic.

## Signals and minimization

| Signal family | Safe design | Prohibited behavior |
| --- | --- | --- |
| Network | Rate buckets for validated client IP after configured trusted-proxy processing; IPv4/IPv6 normalization/prefix policy approved later | Trust arbitrary `X-Forwarded-For`; permanent raw-IP identity; IP-only blocking |
| QR/source | Valid/invalid resolution velocity, source-specific submission rate, rotation/deactivation state | Logging full public code; revealing invalid reason/context |
| Session | Short-lived first-party anonymous cookie, opaque server session, submission nonce | Cross-site/persistent fingerprint, high-entropy hardware attributes |
| Submission | Idempotency key/digest, minimum plausible duration, bounded answer-pattern/content digest, repeated-identical detection | Storing patient free text in abuse logs; treating similarity as proof |
| Request quality | Missing/abnormal allowlisted headers, user-agent category anomaly, method/content-type/body-size violations | Unique browser fingerprint or invasive telemetry |
| Challenge | CAPTCHA proof/failure count only when suspicious, accessibility-safe alternative | Challenge on NORMAL traffic; sending patient content to provider |

## Risk classification state machine

```mermaid
stateDiagram-v2
  [*] --> NORMAL
  NORMAL --> ELEVATED: weak combined anomalies
  ELEVATED --> NORMAL: clean activity / recovery window
  ELEVATED --> SUSPICIOUS: multiple corroborating signals
  SUSPICIOUS --> ELEVATED: successful accessible challenge / cooldown
  SUSPICIOUS --> BLOCKED: severe or repeated abuse
  BLOCKED --> ELEVATED: bounded recovery or authorized review
```

| Class | Signal combination | Allowed/rate behavior | CAPTCHA/UX/localized error | Logging/retention/recovery/accessibility | Tests |
| --- | --- | --- | --- | --- | --- |
| NORMAL | Valid QR/session, plausible velocity/time, no meaningful duplicates | Normal bounded quotas; complete intended flow | Never CAPTCHA; no abuse error | Minimal aggregate metrics; retention placeholder DEC-025; accessible one-minute flow | Normal/shared-IP/load/accessibility |
| ELEVATED | One or more weak signals, such as higher source velocity or header anomaly, without corroborated automation | Tighter per-session/source shaping but do not reject solely on IP | Usually no CAPTCHA; transparent short delay only if approved; generic retry message | Privacy-minimized signal type/severity; cooldown returns NORMAL | Shared Wi-Fi, IPv4/IPv6, false-positive |
| SUSPICIOUS | Corroborated velocity+duplicate/nonce/probing anomalies or repeated invalid attempts | Restrict high-cost actions; allow safe QR/help path | Accessibility-safe CAPTCHA or alternative; generic localized verification/retry message | Record allowlisted signals/outcome; successful challenge returns ELEVATED; retention DEC-025 | Bot, enumeration, challenge success/failure/provider outage |
| BLOCKED | Severe/repeated corroborated abuse, invalid challenge repetition, or active unsafe source determination | Temporarily reject affected session/source dimension; do not hospital-wide block shared IP | No reason disclosure; localized temporary-unavailable/retry guidance and accessible support path | Security alert at threshold; bounded recovery/manual review policy; no permanent fingerprint | Recovery, non-collateral blocking, denial timing |

## Evaluation order

1. Determine network source only through configured trusted proxy metadata; discard client-supplied forwarding chain outside it.
2. Apply absolute request size/method/content-type limits.
3. Evaluate IP/prefix and QR-source rate buckets as separate signals.
4. Resolve the opaque QR generically; record only minimized success/failure category.
5. Validate anonymous cookie/session/nonce and idempotency binding.
6. Evaluate plausible completion duration, request velocity, duplicate digest/pattern, and invalid-probe history.
7. Combine weighted signal categories; no single shared-IP signal reaches BLOCKED.
8. Permit, shape, challenge, or temporarily block; return privacy-safe localized output.

## Idempotency and duplicate semantics

Idempotency protects retries; it is not an identity. Same key+same canonical digest returns the prior opaque completion. Same key+different digest conflicts. A duplicate-content signal may elevate risk but cannot silently merge distinct legitimate patients. Accepted/rejected/test/synthetic records remain distinguishable. Nonces are session-bound, single-purpose, time-bounded, and never logged raw.

## Availability and false positives

CAPTCHA/provider failure must not produce misleading acceptance. The approved production policy must choose a privacy- and accessibility-safe degraded path; until DEC-025, synthetic testing may exercise fail-closed for high-risk submission and retry guidance without selecting a provider. Temporary blocks expire/recover under an approved window and provide a non-identifying accessible alternative. Operations can deactivate/rotate a compromised source prospectively without changing history.

## Future one-time visit token

A visit token is `DEFERRED_POST_V1`. No token endpoint, field, or dependency is implemented. A future HIS-backed design requires a scope decision, privacy/entropy/lifecycle contract, abuse analysis, and ADR if architecture changes.

## Audit, telemetry, and tests

Abuse telemetry contains source internal ID where permitted, signal type/severity, outcome, coarse time, and correlation; never full QR code, raw cookie/session/idempotency/nonce, free text, phone, or unrestricted headers. Planned tests map to WF-PUBLIC-001..018 and TH-ABUSE-001..005/TH-DOS-001..003: rate limits, shared-IP fairness, trusted-proxy spoofing, IPv4/IPv6 normalization, enumeration, nonce/idempotency replay, duplicate patterns, minimum time, CAPTCHA escalation/accessibility/outage, false-positive recovery, retention/redaction.
