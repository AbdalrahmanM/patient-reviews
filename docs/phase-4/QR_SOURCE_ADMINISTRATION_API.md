# QR Source Administration API

All routes are under `/api/v1/admin`, use opaque UUID administration references, strict unknown-field rejection, global backend authorization, safe errors, and bounded pagination (maximum 50).

| Operation                          | Route                                                                      | Control                                             |
| ---------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------- |
| List/detail/history                | `GET /qr-sources`, `GET /qr-sources/:ref`, `GET /qr-sources/:ref/bindings` | `qr_source.read`                                    |
| Create                             | `POST /qr-sources`                                                         | `qr_source.manage`, step-up, CSRF                   |
| Initial bind/rebind                | `POST /qr-sources/:ref/bindings`                                           | `qr_source.manage`, step-up, CSRF, expected version |
| Activate/suspend/reactivate/retire | `POST /qr-sources/:ref/{action}`                                           | `qr_source.manage`, step-up, CSRF, expected version |
| Rotate public reference            | `POST /qr-sources/:ref/rotate-public-reference`                            | `qr_source.manage`, step-up, CSRF, expected version |
| Generate artifact                  | `GET /qr-sources/:ref/qr.svg` or `.png`                                    | `qr_source.manage`                                  |
| Withdraw version                   | `POST /survey-versions/:ref/withdraw`                                      | `survey.publish`, step-up, CSRF, expected version   |

Source creation accepts only a machine code. Binding accepts one published-version administration reference, one governed reason, an expected source version, and constrained context UUIDs. Public references, URLs, status, timestamps, actors, and artifact payloads are never mass-assigned.

The stronger step-up requirement follows the direct Phase 4B implementation control, matching the Phase 4A publication precedent; canonical role-permission mappings are unchanged.
