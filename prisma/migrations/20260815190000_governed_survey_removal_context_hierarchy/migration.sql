ALTER TYPE "GovernedContextType" ADD VALUE IF NOT EXISTS 'HOSPITAL';
ALTER TYPE "GovernedContextType" ADD VALUE IF NOT EXISTS 'CLINIC';
ALTER TYPE "GovernedContextType" ADD VALUE IF NOT EXISTS 'ROOM';
ALTER TYPE "GovernedContextType" ADD VALUE IF NOT EXISTS 'SERVICE_POINT';

ALTER TABLE "survey_template" ADD COLUMN "removed_at" TIMESTAMPTZ(6);
CREATE INDEX "survey_template_removed_at_idx" ON "survey_template"("removed_at");

ALTER TABLE "governed_distribution_context" ADD COLUMN "parent_id" UUID;
ALTER TABLE "governed_distribution_context" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "governed_distribution_context"
  ADD CONSTRAINT "governed_distribution_context_parent_id_fkey"
  FOREIGN KEY ("parent_id") REFERENCES "governed_distribution_context"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "governed_distribution_context_parent_id_active_idx"
  ON "governed_distribution_context"("parent_id", "active");

ALTER TABLE "qr_source_binding" ADD COLUMN "context_id" UUID;
ALTER TABLE "qr_source_binding" DROP CONSTRAINT "qr_source_binding_context_check";
ALTER TABLE "qr_source_binding"
  ADD CONSTRAINT "qr_source_binding_context_check" CHECK (
    "context_id" IS NOT NULL OR "department_reference" IS NOT NULL OR
    "unit_reference" IS NOT NULL OR "floor_reference" IS NOT NULL OR
    "location_reference" IS NOT NULL
  );
UPDATE "qr_source_binding" AS binding
SET "context_id" = context."id"
FROM "governed_distribution_context" AS context
WHERE binding."context_id" IS NULL
  AND context."administration_reference" = COALESCE(
    binding."location_reference",
    binding."floor_reference",
    binding."unit_reference",
    binding."department_reference"
  );
ALTER TABLE "qr_source_binding"
  ADD CONSTRAINT "qr_source_binding_context_id_fkey"
  FOREIGN KEY ("context_id") REFERENCES "governed_distribution_context"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "qr_source_binding_context_id_ended_at_idx" ON "qr_source_binding"("context_id", "ended_at");

INSERT INTO "permission" ("id", "code", "description", "data_class", "status", "is_system", "updated_at")
VALUES (gen_random_uuid(), 'historical_response.read', 'Read historical responses for removed surveys', 'RESTRICTED_SENSITIVE', 'ACTIVE', true, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "role_permission" ("role_id", "permission_id")
SELECT role."id", permission."id"
FROM "role", "permission"
WHERE role."code" IN ('SUPER_ADMIN', 'QUALITY_PATIENT_EXPERIENCE')
  AND permission."code" = 'historical_response.read'
ON CONFLICT DO NOTHING;
