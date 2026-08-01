# RBAC and Data-Scope Matrix

## Status and legend

This is the approved canonical Version 1 permission taxonomy. It is governed with `AUTHORIZATION_MODEL_V1.md`. Production session, Conditional Access, access-review, and large-export thresholds remain open.

Role abbreviations:

- `SA` - `SUPER_ADMIN`
- `GM` - `GENERAL_MANAGER`
- `CMO` - `CHIEF_MEDICAL_OFFICER`
- `DM` - `DEPARTMENT_MANAGER`
- `QPE` - `QUALITY_PATIENT_EXPERIENCE`

Scope labels:

- `Global` - all records of the permitted data class.
- `Assigned` - explicit approved department/organizational assignment and its approved descendants.
- `Medical assigned` - approved medical-service assignment plus doctor-data eligibility.
- `Non-doctor assigned` - approved case/report assignment excluding doctor-evaluation details.
- `Object` - the specifically authorized record.

`Yes*` under step-up means the source explicitly requires step-up for the sensitive form of that action. Every capability not granted by an approved role assignment SHALL be denied.

## Approved permission taxonomy

| Permission | Capability | Approved default roles | Required data scope | Step-up | Audit event |
| --- | --- | --- | --- | --- | --- |
| `department.read` | Read department and approved child structure | SA, GM, CMO, DM | SA/GM Global; CMO Medical assigned; DM Assigned | No | Unauthorized attempts |
| `department.manage` | Create/update/deactivate departments, units, floors, locations | SA | Global | Yes* for major department deletion/deactivation | Yes |
| `response.read` | Read general survey responses | SA, GM, DM | SA/GM Global; DM Assigned | No | Unauthorized attempts |
| `response.export` | Export/print authorized response records | SA, GM, DM | SA/GM Global; DM Assigned | Yes* when large | Yes |
| `doctor_response.read` | Read doctor-evaluation details | SA, GM, CMO | SA/GM Global; CMO Medical assigned | No | Unauthorized attempts |
| `case.read` | Read follow-up cases | SA, GM, CMO, DM, QPE | SA/GM Global; CMO Medical assigned; DM Assigned; QPE Non-doctor assigned | No | Unauthorized attempts |
| `case.assign` | Assign or reassign a case | None by default | Object within authorized scope | No | Yes |
| `case.update_status` | Execute approved non-close status transitions | QPE; other roles none by default | QPE Non-doctor assigned | No | Yes |
| `case.add_internal_note` | Add an internal note | DM, QPE | DM Assigned; QPE Non-doctor assigned | No | Yes through case activity |
| `case.record_contact` | Record contact attempt/outcome | None by default | Object within authorized scope | No | Yes |
| `case.close` | Close a case under the approved state model | None by default | Object within authorized scope | No | Yes |
| `case.reopen` | Reopen a closed case under the approved state model | None by default | Object within authorized scope | No | Yes |
| `phone.masked_read` | Read the masked phone representation | None by default | Object within authorized scope | No | Unauthorized attempts |
| `phone.decrypt` | Decrypt and view a phone number for approved purpose | None by default; eligible only for explicitly granted SA, scoped DM, or scoped QPE | Object within authorized scope | Yes | Yes, every attempt/outcome |
| `survey.read` | Read survey templates, versions, and content | SA | Global | No | Unauthorized attempts |
| `survey.create` | Create a survey template and initial draft | SA | Global | No | Yes |
| `survey.edit_draft` | Edit draft questions, order, rules, and content | SA | Global | No | Yes |
| `survey.translation.manage` | Create/edit Turkish, Arabic, and English draft translations | SA | Global | No | Yes |
| `survey.publish` | Publish, withdraw, or otherwise transition survey versions | SA | Global | No | Yes |
| `qr_source.read` | Read QR source inventory and assignments | SA | Global | No | Unauthorized attempts |
| `qr_source.manage` | Create, activate, deactivate, rotate, or relink QR sources | SA | Global | No | Yes |
| `user.read` | Read staff user records and assignments | SA | Global | No | Unauthorized attempts |
| `user.manage` | Provision, disable, or update internal staff records | SA | Global | Yes* when authorization changes | Yes |
| `role.manage` | Create/change role definitions where allowed | SA | Global | Yes | Yes |
| `permission.assign` | Grant/revoke permissions, scopes, or `SUPER_ADMIN` | SA | Global | Yes | Yes |
| `audit.read` | Read administrative/security audit events | SA | Global | No | Yes for access/export |
| `report.read` | Read authorized dashboards, daily/monthly reports, and KPIs | SA, GM, CMO, QPE | SA/GM Global; CMO Medical assigned; QPE Non-doctor assigned/daily | No | Unauthorized attempts |
| `report.export` | Export authorized report artifacts | SA, GM, CMO | SA/GM Global; CMO Medical assigned | Yes* when large | Yes |
| `report.print` | Render/print authorized reports | SA, GM, CMO, DM | SA/GM Global; CMO Medical assigned; DM Assigned | No | Yes |
| `notification.read` | Read in-app notifications | SA, GM, CMO, DM, QPE | Same scope as referenced case/report | No | Unauthorized attempts |
| `system_settings.manage` | Manage non-retention system settings | SA | Global | No | Yes |
| `retention_settings.manage` | Change approved retention configuration | SA | Global | Yes | Yes |

The table separates permissions that the source previously bundled into broad roles. `None by default` is a deliberate default denial: an eligible user needs an explicit grant and applicable scope.

## Default role boundaries

| Role | Approved baseline | Explicit exclusions | Explicit-grant rule |
| --- | --- | --- | --- |
| SA | Global system management, all evaluations, reports, audit | No implicit phone decryption or default-denied case command | Explicit grant required for default-denied actions |
| GM | Global read/report, department comparison, doctor details, cases, export/print | No structural changes; not eligible for phone decryption | Explicit grant required for eligible default-denied case actions |
| CMO | Medical/doctor read, comparisons, case review, senior reports | No settings; no outside-scope data; not eligible for phone decryption | Explicit grant required for eligible default-denied case actions |
| DM | Assigned-department responses/cases, export/print, internal notes | No other departments; no doctor details; no question editing | May receive explicit scoped phone/case grants where eligible |
| QPE | Authorized non-doctor cases, daily report, notes/status | No doctor-evaluation details | May receive explicit scoped phone/case grants where eligible |

## Mandatory backend enforcement

1. A protected operation SHALL require both a granted permission and an authorized data scope.
2. Client navigation and hidden controls SHALL NOT grant access.
3. Policy evaluation SHALL occur before protected data is returned or changed.
4. A Department Manager SHALL be denied access to every unassigned department.
5. Doctor details SHALL require `doctor_response.read` in addition to ordinary response/case/report access.
6. A Quality/Patient Experience case view SHALL exclude doctor details even if a broad case assignment overlaps the same department.
7. Unauthorized attempts SHALL be rejected and audited without sensitive request payloads.
8. Explicit deny overrides grants; multiple effective-dated assignments combine only inside their scopes; expired or revoked assignments provide no access.

## Step-up requirements

The source and owner decisions require step-up authentication for:

- changing user permissions or granting `SUPER_ADMIN`;
- decrypting a phone number;
- exporting a large volume of data;
- changing retention settings; and
- deleting or deactivating a major department.

The exact production session, Conditional Access, threshold, and privileged-activation policy remains DEC-017 and DEC-020.

## Audit requirements

Every permission marked “Yes” SHALL emit the approved audit envelope from DEC-024. Audit metadata SHALL identify the actor, permission/action, safe target identifier, scope, outcome, timestamp, and correlation ID without phone numbers, patient comments, tokens, or session identifiers.
