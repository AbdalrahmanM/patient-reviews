# Patient Mobile Wireframes - Version 1

## Recommendation and status

**Recommendation:** use a hybrid presentation: a short language/introduction entry followed by one compact scrolling survey page containing the six rating questions, with low-rating and contact fields revealed inline. This is a design recommendation pending project-owner approval, not an approved requirement.

| Model | One-minute target | Accessibility/recovery | Arabic/slow network | Decision |
| --- | --- | --- | --- | --- |
| One compact scrolling page | Fastest, fewest transitions | Easy overview but can become dense at large text | One load; Arabic expansion manageable with vertical flow | Strong candidate |
| One question per step | More transitions and progress bookkeeping | Clear focus, but back/recovery and error navigation are longer | Repeated rendering/network risks; expanded step labels | Not recommended for six short ratings |
| Hybrid | Fast ratings in one form; separates only entry/context | Conditional requirements stay adjacent; progress remains visible | One essential content load; vertical RTL-friendly layout | **Recommended** |

The normal path never shows CAPTCHA, requires no sign-in and displays no internal identifier, department, unit, floor, location or administrative term.

## Patient flow

```mermaid
flowchart TD
  A["PT-QR-001 Resolve QR"] --> B["PT-LANG-001 Select TR / AR / EN"]
  A --> X["PT-QR-002 Generic unavailable"]
  B --> C["PT-INTRO-001 Purpose and privacy summary"]
  C --> D["PT-SURVEY-002 Six compact ratings"]
  D -->|all 4 or 5| E["PT-CONTACT-001 Optional contact"]
  D -->|any <= 3| F["PT-LOW-001 Structured reason"]
  F --> G["PT-LOW-003 Mandatory explanation"]
  G --> E
  E -->|contact selected| H["PT-CONTACT-004 Phone"]
  E -->|not selected| I["PT-SUBMIT-001 Ready to submit"]
  H --> I
  I -->|suspicious only| J["PT-CAPTCHA-001 Challenge"]
  I --> K["PT-SUBMIT-002 Submitting"]
  J --> K
  K --> L["PT-SUCCESS-001 Thank you"]
  K --> M["PT-ERROR-001 Recoverable failure"]
  M --> K
```

## Screen inventory

Each ID is unique. “State” entries are intentionally documented as screens because they require distinct content, focus/status and recovery behavior.

| # | Screen ID | Required presentation and interaction | Accessibility / localization / error notes |
| ---: | --- | --- | --- |
| 1 | `PT-QR-001` | Valid QR loading; logo placeholder, concise “Opening survey” status, reserved layout | Polite live status; no spinner-only meaning; TR/AR/EN managed fallback shell; no context disclosure |
| 2 | `PT-QR-002` | Invalid/expired/rotated/deactivated/unavailable collapse to one calm message and retry | Same localized content for all code states; focus heading; never reveal existence or reason |
| 3 | `PT-LANG-001` | Three full-width language choices: Türkçe, العربية, English | Each language named in itself; current choice announced; no browser auto-detection |
| 4 | `PT-LANG-002` | Turkish selected; `lang=tr`, LTR survey preview/continue | Turkish managed copy; long labels wrap |
| 5 | `PT-LANG-003` | Arabic selected; `lang=ar`, direction changes before survey | RTL layout and logical focus order; mixed phone/numbers isolated |
| 6 | `PT-LANG-004` | English selected; `lang=en`, LTR preview/continue | English parity; no default-language privilege |
| 7 | `PT-INTRO-001` | Short purpose, approximate duration, Start/Continue | Plain patient language; single primary action; heading and main landmark |
| 8 | `PT-PRIVACY-001` | Short privacy notice plus link to versioned full legal/privacy notice | Link opens accessible page/region without losing answers; notice/version managed in selected language |
| 9 | `PT-SURVEY-001` | Standard rating question with five large labeled stars/values | Fieldset/legend; value “n of 5”; arrow or direct choice keys; 44x44 minimum targets |
| 10 | `PT-SURVEY-002` | Six compact rating questions stacked vertically; progress “6 short questions” | No horizontal star compression; one question group at a time in reading order |
| 11 | `PT-SURVEY-003` | Rating selected; selected star/value and text confirmation | Selection not color-only; status available in group name/value |
| 12 | `PT-SURVEY-004` | Rating changed; prior value replaced, conditional state recalculated | Announcement is concise; focus stays on changed control; entered conditional text preserved where safe |
| 13 | `PT-SURVEY-005` | Rating <=3 selected; inline low-rating section appears directly after ratings | Announce newly required fields; do not hide or defer them |
| 14 | `PT-LOW-001` | Versioned single-choice structured dissatisfaction reasons including Other | Radio group with legend; translated exact survey-version labels |
| 15 | `PT-LOW-002` | Other selected; retain code and show any governed clarification without replacing free text | “Other” meaning localized; required explanation remains visible |
| 16 | `PT-LOW-003` | Mandatory free-text explanation; display 4-word, 20-normalized-character minimum and 1000 max | Persistent requirements, textarea label/help/count; Unicode-aware; original input preserved on correctable error |
| 17 | `PT-LOW-004` | Missing explanation on submit | Error summary links/focuses textarea; `LOW_RATING_REASON_REQUIRED`; no text echo |
| 18 | `PT-LOW-005` | Minimum-word error | Localized “at least 4 words” plus remaining guidance; do not expose normalization internals |
| 19 | `PT-LOW-006` | Minimum-character error | Localized “at least 20 characters”; may coexist with word error; one clear summary |
| 20 | `PT-LOW-007` | Maximum-length error | Prevent/announce 1000-character maximum without deleting content; bounded counter |
| 21 | `PT-CONTACT-001` | Optional contact request introduced after questions; unchecked by default | Explain follow-up-only purpose before choice; never preselect |
| 22 | `PT-CONTACT-002` | Contact not selected; phone absent; submit remains available | Do not submit stray hidden phone data; optional state announced only if needed |
| 23 | `PT-CONTACT-003` | Contact selected; consent/purpose summary and phone appear | Newly revealed field announced and placed next in focus order |
| 24 | `PT-CONTACT-004` | Phone input with country-code/E.164-oriented guidance | Correct input mode is usability only; accessible label; mixed direction safe; no value in URL |
| 25 | `PT-CONTACT-005` | Phone-format validation error | `CONTACT_PHONE_REQUIRED`/safe field error; no echo in summary; focus input |
| 26 | `PT-SUBMIT-001` | Standard ready-to-submit state; primary Submit; brief privacy reminder | Button describes action; conditional required fields already visible; no unnecessary review page |
| 27 | `PT-SUBMIT-002` | Submission loading; controls protected from accidental duplicate action | Announce “Submitting”; no premature success; keep values visually stable |
| 28 | `PT-SUCCESS-001` | Localized thank-you only; no response/case/internal number | Focus success heading; completion announced once; no back-to-sensitive-details link |
| 29 | `PT-ERROR-001` | Recoverable network failure; answers retained locally for retry | Calm temporary message, retry action and correlation only if safe; focus banner |
| 30 | `PT-ERROR-002` | Retry in progress | Reuses same idempotency key; loading announcement; cancel only if safe |
| 31 | `PT-SUCCESS-002` | Idempotent successful retry returns same completion | Same thank-you as original success; never say duplicate case/response |
| 32 | `PT-ERROR-003` | Idempotency conflict | Explain attempt cannot be reused; start fresh session/attempt; no internal digest detail |
| 33 | `PT-ERROR-004` | Anonymous session expired | Localized restart-from-QR action; no sign-in terminology; clear unsafe cached session data |
| 34 | `PT-ERROR-005` | Survey version unavailable | Generic survey no longer available; restart from QR; no version ID |
| 35 | `PT-ERROR-006` | QR rotated while form is open | Same unavailable presentation as governed race; never disclose rotation reason |
| 36 | `PT-CAPTCHA-001` | Accessible CAPTCHA only after SUSPICIOUS classification | Explain verification generically; accessible alternative; minimal provider data |
| 37 | `PT-CAPTCHA-002` | Challenge failure | Preserve answers; retry/alternative; no abuse score or fingerprint disclosure |
| 38 | `PT-CAPTCHA-003` | Provider unavailable | No misleading acceptance; approved degraded/retry path remains DEC-025; accessible status |
| 39 | `PT-NET-001` | Slow network: text/controls first, compact skeleton/status, defer nonessential brand media | Loading announced once; no timeout countdown unless meaningful |
| 40 | `PT-NET-002` | Offline state before/during submit | Show offline and reconnect status; never claim queued/accepted unless contract supports it |
| 41 | `PT-A11Y-001` | Full Arabic RTL survey including ratings, reasons, contact and errors | Visual mirroring with logical DOM order; numerals/rating semantics not reversed |
| 42 | `PT-A11Y-002` | Large-text state | Single column; no clipping/horizontal scroll; sticky action becomes normal flow if it obscures content |
| 43 | `PT-A11Y-003` | Keyboard-only path | Visible focus; logical order; stars operable; revealed fields receive appropriate announcement, not forced focus |
| 44 | `PT-A11Y-004` | Screen-reader order: language, title, privacy, each question/choice, conditional reasons, contact, errors, submit, status | Error summary precedes invalid fields after submit; RTL reading order remains logical |
| 45 | `PT-A11Y-005` | Reduced-motion state: no animated star/progress transitions; instant reveal with status announcement | Function and status unchanged |

## Low-fidelity wireframes

### PT-LANG-001 - language entry

```text
+----------------------------------+
| [Approved hospital logo area]    |
|                                  |
| Choose your language             |
|                                  |
| [ Türkçe                     ]    |
| [ العربية                    ]    |
| [ English                     ]   |
|                                  |
| Privacy and accessibility link   |
+----------------------------------+
```

### PT-SURVEY-002 - recommended compact survey

```text
+----------------------------------+
| Survey                           |
| 6 short questions                |
|                                  |
| 1. How would you rate ...?       |
| [★ 1][★ 2][★ 3][★ 4][★ 5]       |
|                                  |
| 2. How would you rate ...?       |
| [★ 1][★ 2][★ 3][★ 4][★ 5]       |
| ... questions 3-6 ...            |
|                                  |
| [Conditional section if needed]  |
| [Optional contact section]       |
|                                  |
| [ Submit feedback ]              |
+----------------------------------+
```

At narrow widths or large text, the five choices may use a stacked/segmented accessible alternative; targets never shrink and the page never scrolls horizontally.

### PT-LOW-001 / PT-LOW-003 - low-rating disclosure

```text
+----------------------------------+
| Tell us what could be better     |
| (Required because a rating is 3  |
| or below)                        |
|                                  |
| ( ) [Translated reason A]        |
| ( ) [Translated reason B]        |
| ( ) Other                        |
|                                  |
| Please explain *                 |
| At least 4 words and 20 chars.   |
| +------------------------------+ |
| |                              | |
| +------------------------------+ |
| 0 / 1000                        |
| [Inline error when applicable]   |
+----------------------------------+
```

### PT-CONTACT-003 - optional contact

```text
+----------------------------------+
| Would you like us to contact you?|
| Your number is used only to      |
| follow up on this feedback.      |
|                                  |
| ( ) No, do not contact me        |
| ( ) Yes, contact me              |
|                                  |
| Phone number *   [only if Yes]   |
| +------------------------------+ |
| | +__ ____________             | |
| +------------------------------+ |
| [Short privacy notice link]      |
+----------------------------------+
```

### PT-ERROR-001 - recoverable failure

```text
+----------------------------------+
| We could not send your feedback. |
| Your answers are still here.     |
| Check your connection and retry. |
|                                  |
| [ Try again ]  [ Return to form ]|
+----------------------------------+
```

## Component inventory

Language selector, page heading/intro, versioned privacy link, progress summary, rating group, structured-reason radio group, mandatory explanation textarea, contact radio group, phone input, validation summary, inline error, submit button, live status, CAPTCHA/alternative, retry banner and success panel. All patient-facing copy is managed and localized.

## Interaction and state notes

1. Selecting or changing a rating recalculates the response-level low-rating condition. If any rating remains <=3, both structured reason and free text remain required.
2. If the trigger clears, safely preserve conditional input during the current session but do not submit it unless the published contract permits; clearly show it is no longer required. Backend rules remain authoritative.
3. Client validation catches missing/range/choice/contact/length errors and moves focus to a linked summary; server errors map to the same localized concepts.
4. Submit uses one idempotency key. A lost response may be retried; same input returns the prior completion, different input conflicts.
5. Offline state never claims background queueing. QR/session/version expiry requires a fresh governed flow.

## Planned implementation tests

Phase 5 E2E and accessibility coverage maps to `ST-DOM-001`, `ST-VAL-001`, `ST-XSS-001`, `ST-QR-001/002`, `ST-ABUSE-001/002`, `ST-IDEM-001`, `ST-DUP-001`, `ST-CRYPTO-002` and DEC-031 visual/native-language evidence. Test TR/AR/EN parity, shared Wi-Fi, slow/offline networks, 200% zoom, keyboard, screen readers, reduced motion, invalid/unavailable QR equivalence and absence of internal/sensitive data.
