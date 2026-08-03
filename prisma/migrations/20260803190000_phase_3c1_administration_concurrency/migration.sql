-- Phase 3C1 adds opaque administration references, optimistic-concurrency markers,
-- and bounded administration indexes. Public references never reuse database primary keys.
ALTER TABLE "internal_user"
  ADD COLUMN "administration_reference" UUID NOT NULL DEFAULT gen_random_uuid();

ALTER TABLE "external_identity"
  ADD COLUMN "administration_reference" UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "user_assignment"
  ADD COLUMN "administration_reference" UUID NOT NULL DEFAULT gen_random_uuid();

ALTER TABLE "explicit_deny"
  ADD COLUMN "administration_reference" UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "doctor_data_eligibility"
  ADD COLUMN "administration_reference" UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;

CREATE UNIQUE INDEX "internal_user_administration_reference_key"
ON "internal_user"("administration_reference");

CREATE UNIQUE INDEX "external_identity_administration_reference_key"
ON "external_identity"("administration_reference");

CREATE UNIQUE INDEX "user_assignment_administration_reference_key"
ON "user_assignment"("administration_reference");

CREATE UNIQUE INDEX "explicit_deny_administration_reference_key"
ON "explicit_deny"("administration_reference");

CREATE UNIQUE INDEX "doctor_data_eligibility_administration_reference_key"
ON "doctor_data_eligibility"("administration_reference");

ALTER TABLE "external_identity" ADD CONSTRAINT "external_identity_positive_version_check"
CHECK ("version" > 0);

ALTER TABLE "explicit_deny" ADD CONSTRAINT "explicit_deny_positive_version_check"
CHECK ("version" > 0);

ALTER TABLE "doctor_data_eligibility" ADD CONSTRAINT "doctor_data_eligibility_positive_version_check"
CHECK ("version" > 0);

CREATE INDEX "internal_user_status_administration_reference_idx"
ON "internal_user"("status", "administration_reference");

CREATE INDEX "external_identity_internal_user_id_administration_reference_idx"
ON "external_identity"("internal_user_id", "administration_reference");

CREATE INDEX "user_assignment_internal_user_id_administration_reference_idx"
ON "user_assignment"("internal_user_id", "administration_reference");

CREATE INDEX "explicit_deny_internal_user_id_administration_reference_idx"
ON "explicit_deny"("internal_user_id", "administration_reference");

CREATE INDEX "doctor_data_eligibility_internal_user_id_administration_reference_idx"
ON "doctor_data_eligibility"("internal_user_id", "administration_reference");
