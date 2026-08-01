# Privacy Logical Baseline

## Document control

- Status: Provisional logical-design baseline approved for synthetic-data design only
- Approval date: 2026-08-01
- Governing decision: DEC-022
- This is not final legal approval for production.

## Governing baseline

The logical design recognizes:

- Turkish Personal Data Protection Law No. 6698;
- the current applicable Personal Health Data Regulation;
- applicable current amendments and official regulatory guidance;
- the hospital's internal KVKK/privacy policies;
- the hospital's personal-data retention and destruction policy;
- the hospital's information-security and access-control policies; and
- applicable contractual, accreditation, and healthcare-sector requirements confirmed by the hospital.

The privacy owner is the hospital's formally designated KVKK/Privacy Officer or Legal/Compliance owner. The specific person or title must be confirmed before production use.

## Required logical capabilities

The Version 1 logical design must support:

- versioned privacy notices;
- explicit contact-request evidence and allowed purpose;
- withdrawal records;
- access and correction request tracking;
- deletion, destruction, or anonymization workflow states;
- retention state and legal-hold compatibility;
- restricted sensitive-data access; and
- auditable sensitive actions.

## Contact and phone-data rules

- Contact request is optional and unchecked by default.
- Phone collection occurs only after an explicit request for contact.
- The only approved purpose is follow-up regarding the submitted feedback and its related case.
- Evidence includes request value, timestamp, language/locale, notice version, survey version, and allowed purpose.
- Valid numbers are normalized to E.164 before application-level authenticated encryption.
- Masked display is the default.
- Plaintext access requires `phone.decrypt`, authorized scope, step-up authentication, and an audit event.
- Withdrawal disables future contact use and creates an immutable event.
- Encrypted phone data enters the future approved deletion/anonymization workflow; this baseline does not invent a retention period.
- Non-phone case history may remain only where legally permitted and operationally required.

## Use restriction and production gate

Only synthetic data may be used until the hospital's authorized privacy/legal owner validates the complete policy set and patient-facing legal wording. Final retention periods, disposition rules, legal holds, production privacy owner, and legal approval remain open under DEC-021 and the production readiness process.
