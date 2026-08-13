# Pilot first-staff provisioning

This operational command is only for a database with no active staff assignments. The intended pilot administrator must first complete one normal Microsoft Entra sign-in so JIT creates the immutable identity link without grants.

Run from a trusted operator environment with `DATABASE_URL` supplied outside source control:

```powershell
$env:DATABASE_URL='<operator-supplied Azure PostgreSQL connection string>'
pnpm pilot:provision-first-staff -- --entra-tenant-id '<tenant UUID>' --entra-object-id '<Entra object UUID>'
```

The command accepts no email address or password, grants only the existing canonical `SUPER_ADMIN` role with `GLOBAL` scope, writes transactional audit/outbox evidence, is idempotent for the same already-provisioned identity, and fails closed when the target identity is absent/inactive, has another assignment, or any active staff assignment already exists. After the first assignment exists, use the authenticated administration UI.

Do not paste the database connection string, client secret, or other credential into tickets, logs, or source-controlled files.

## Governed distribution context provisioning

Before the pilot administrator binds a published survey, a trusted operator must provision at least one human-readable context. The staff UI lists the localized label and retains the reference only as an internal API value; hospital administrators never type or paste a UUID.

```powershell
$env:DATABASE_URL='<operator-supplied Azure PostgreSQL connection string>'
pnpm pilot:provision-context -- --type DEPARTMENT --machine-code cardiology --name-tr Kardiyoloji --name-ar 'أمراض القلب' --name-en Cardiology
```

The command is idempotent by machine code, validates all three localized names, and writes the context plus audit/outbox evidence in one transaction. `UNIT`, `FLOOR`, and `LOCATION` are also accepted. A child context may use `--department-reference '<governed department reference>'`; this operator-only reference is not exposed as a normal staff form field.

The Azure pilot uses the controlled database provisioning image (`packages/database/Dockerfile.provision`). Build the image from the repository root and run this command from that trusted operator container; the image contains both pilot provisioners. Do not use SQL or edit Azure PostgreSQL manually. After the command reports `PROVISIONED` or `ALREADY_PROVISIONED`, `GET /api/v1/admin/distribution-contexts?locale=en` will return the active localized context to a globally scoped staff member with `qr_source.manage`.

The staff verification sequence is: refresh the survey editor or QR detail page, select the published survey version, select the provisioned context, bind with the displayed current version, refresh, activate with the new current version, then scan the canonical QR. The public survey remains unavailable until both the governed binding and active lifecycle state exist.
