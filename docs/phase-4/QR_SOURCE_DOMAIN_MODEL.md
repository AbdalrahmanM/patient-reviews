# QR Source Domain Model

`QrSource` is a stable distribution-channel identity, separate from both `SurveyTemplate` and `SurveyVersion`. It has an opaque UUID administration reference, a server-generated 256-bit opaque public reference, a language-independent machine code, an optimistic version, lifecycle evidence, and no patient or staff identity.

`QrSourceBinding` is an effective-dated immutable history row linking one source to one immutable published version and the governed department, unit, floor, and location context. Organization tables are not yet approved, so Phase 4B stores only optional opaque UUID references and requires at least one. These references do not grant authorization and no organization CRUD is introduced.

Source requirement: template/source separation, opaque public code, prospective effective-dated assignment, preserved response attribution, and context for department/unit/floor/location. Derived technical decision: the implementation uses `INACTIVE`, `ACTIVE`, `SUSPENDED`, and `RETIRED` to express the governed lifecycle without deletion.

Internal database IDs never cross repository contracts. Public version identity uses a new immutable UUID `public_reference`, distinct from its administration reference.
