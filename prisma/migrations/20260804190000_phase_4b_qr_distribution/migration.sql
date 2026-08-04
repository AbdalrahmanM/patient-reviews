-- Add an immutable public-facing reference distinct from survey administration identity.
ALTER TABLE "survey_version"
  ADD COLUMN "public_reference" UUID NOT NULL DEFAULT gen_random_uuid();

CREATE UNIQUE INDEX "survey_version_public_reference_key"
  ON "survey_version"("public_reference");

CREATE TYPE "QrSourceStatus" AS ENUM ('INACTIVE', 'ACTIVE', 'SUSPENDED', 'RETIRED');
CREATE TYPE "QrBindingReason" AS ENUM (
  'INITIAL_ASSIGNMENT',
  'SURVEY_VERSION_CHANGE',
  'CONTEXT_CHANGE',
  'CORRECTION'
);
CREATE TYPE "QrLifecycleReason" AS ENUM (
  'ADMINISTRATIVE',
  'COMPROMISED',
  'SUSPICIOUS_MISUSE',
  'MATERIAL_CONTEXT_MOVE',
  'SURVEY_UNAVAILABLE'
);

CREATE TABLE "qr_source" (
  "id" UUID NOT NULL,
  "administration_reference" UUID NOT NULL,
  "public_reference" VARCHAR(64) NOT NULL,
  "machine_code" VARCHAR(80) NOT NULL,
  "status" "QrSourceStatus" NOT NULL DEFAULT 'INACTIVE',
  "version" INTEGER NOT NULL DEFAULT 1,
  "created_by_id" UUID NOT NULL,
  "last_modified_by_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "activated_at" TIMESTAMPTZ(6),
  "suspended_at" TIMESTAMPTZ(6),
  "retired_at" TIMESTAMPTZ(6),
  "lifecycle_reason" "QrLifecycleReason",
  CONSTRAINT "qr_source_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "qr_source_version_check" CHECK ("version" > 0),
  CONSTRAINT "qr_source_machine_code_check" CHECK ("machine_code" ~ '^[a-z][a-z0-9_]{2,79}$'),
  CONSTRAINT "qr_source_public_reference_check" CHECK ("public_reference" ~ '^qrs_[A-Za-z0-9_-]{43}$'),
  CONSTRAINT "qr_source_time_order_check" CHECK (
    "created_at" <= "updated_at" AND
    ("activated_at" IS NULL OR "activated_at" >= "created_at") AND
    ("suspended_at" IS NULL OR "suspended_at" >= "activated_at") AND
    ("retired_at" IS NULL OR "retired_at" >= "created_at")
  ),
  CONSTRAINT "qr_source_lifecycle_shape_check" CHECK (
    ("status" = 'INACTIVE' AND "activated_at" IS NULL AND "suspended_at" IS NULL AND "retired_at" IS NULL) OR
    ("status" = 'ACTIVE' AND "activated_at" IS NOT NULL AND "suspended_at" IS NULL AND "retired_at" IS NULL) OR
    ("status" = 'SUSPENDED' AND "activated_at" IS NOT NULL AND "suspended_at" IS NOT NULL AND "retired_at" IS NULL) OR
    ("status" = 'RETIRED' AND "retired_at" IS NOT NULL)
  )
);

CREATE TABLE "qr_source_binding" (
  "id" UUID NOT NULL,
  "qr_source_id" UUID NOT NULL,
  "survey_version_id" UUID NOT NULL,
  "department_reference" UUID,
  "unit_reference" UUID,
  "floor_reference" UUID,
  "location_reference" UUID,
  "reason" "QrBindingReason" NOT NULL,
  "effective_from" TIMESTAMPTZ(6) NOT NULL,
  "ended_at" TIMESTAMPTZ(6),
  "created_by_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "qr_source_binding_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "qr_source_binding_context_check" CHECK (
    "department_reference" IS NOT NULL OR "unit_reference" IS NOT NULL OR
    "floor_reference" IS NOT NULL OR "location_reference" IS NOT NULL
  ),
  CONSTRAINT "qr_source_binding_period_check" CHECK (
    "ended_at" IS NULL OR "ended_at" >= "effective_from"
  )
);

CREATE UNIQUE INDEX "qr_source_administration_reference_key" ON "qr_source"("administration_reference");
CREATE UNIQUE INDEX "qr_source_public_reference_key" ON "qr_source"("public_reference");
CREATE UNIQUE INDEX "qr_source_machine_code_key" ON "qr_source"("machine_code");
CREATE INDEX "qr_source_status_administration_reference_idx" ON "qr_source"("status", "administration_reference");
CREATE INDEX "qr_source_created_at_administration_reference_idx" ON "qr_source"("created_at", "administration_reference");
CREATE INDEX "qr_source_binding_qr_source_id_effective_from_idx" ON "qr_source_binding"("qr_source_id", "effective_from");
CREATE INDEX "qr_source_binding_survey_version_id_ended_at_idx" ON "qr_source_binding"("survey_version_id", "ended_at");
CREATE INDEX "qr_source_binding_context_idx" ON "qr_source_binding"(
  "department_reference", "unit_reference", "floor_reference", "location_reference"
);
CREATE UNIQUE INDEX "qr_source_binding_one_current_idx"
  ON "qr_source_binding"("qr_source_id") WHERE "ended_at" IS NULL;

ALTER TABLE "qr_source" ADD CONSTRAINT "qr_source_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "qr_source" ADD CONSTRAINT "qr_source_last_modified_by_id_fkey"
  FOREIGN KEY ("last_modified_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "qr_source_binding" ADD CONSTRAINT "qr_source_binding_qr_source_id_fkey"
  FOREIGN KEY ("qr_source_id") REFERENCES "qr_source"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "qr_source_binding" ADD CONSTRAINT "qr_source_binding_survey_version_id_fkey"
  FOREIGN KEY ("survey_version_id") REFERENCES "survey_version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "qr_source_binding" ADD CONSTRAINT "qr_source_binding_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION "assert_qr_binding_published_version"() RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "survey_version" sv
    JOIN "survey_template" st ON st."id" = sv."survey_template_id"
    WHERE sv."id" = NEW."survey_version_id"
      AND sv."status" = 'PUBLISHED'
      AND st."status" = 'ACTIVE'
  ) THEN
    RAISE EXCEPTION 'QR source binding requires a distributable published survey version'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION "assert_qr_source_lifecycle_transition"() RETURNS trigger AS $$
BEGIN
  IF OLD."status" = 'RETIRED' THEN
    RAISE EXCEPTION 'retired QR source lifecycle is immutable' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW."status" = 'ACTIVE' AND NOT EXISTS (
    SELECT 1 FROM "qr_source_binding" qsb
    JOIN "survey_version" sv ON sv."id" = qsb."survey_version_id"
    JOIN "survey_template" st ON st."id" = sv."survey_template_id"
    WHERE qsb."qr_source_id" = NEW."id" AND qsb."ended_at" IS NULL
      AND sv."status" = 'PUBLISHED' AND st."status" = 'ACTIVE'
  ) THEN
    RAISE EXCEPTION 'active QR source requires a distributable current binding'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "qr_binding_published_version_trigger"
  BEFORE INSERT OR UPDATE OF "survey_version_id", "ended_at" ON "qr_source_binding"
  FOR EACH ROW WHEN (NEW."ended_at" IS NULL)
  EXECUTE FUNCTION "assert_qr_binding_published_version"();

CREATE TRIGGER "qr_source_lifecycle_transition_trigger"
  BEFORE UPDATE ON "qr_source"
  FOR EACH ROW WHEN (OLD."status" IS DISTINCT FROM NEW."status")
  EXECUTE FUNCTION "assert_qr_source_lifecycle_transition"();
