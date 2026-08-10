CREATE TYPE "GovernedContextType" AS ENUM ('DEPARTMENT', 'UNIT', 'FLOOR', 'LOCATION');

CREATE TABLE "governed_distribution_context" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "administration_reference" UUID NOT NULL DEFAULT gen_random_uuid(),
    "type" "GovernedContextType" NOT NULL,
    "machine_code" VARCHAR(80) NOT NULL,
    "name_tr" VARCHAR(200) NOT NULL,
    "name_ar" VARCHAR(200) NOT NULL,
    "name_en" VARCHAR(200) NOT NULL,
    "department_reference" UUID,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "governed_distribution_context_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "governed_distribution_context_administration_reference_key" ON "governed_distribution_context"("administration_reference");
CREATE UNIQUE INDEX "governed_distribution_context_machine_code_key" ON "governed_distribution_context"("machine_code");
CREATE INDEX "governed_distribution_context_active_type_administration_reference_idx" ON "governed_distribution_context"("active", "type", "administration_reference");
CREATE INDEX "governed_distribution_context_department_reference_active_idx" ON "governed_distribution_context"("department_reference", "active");
