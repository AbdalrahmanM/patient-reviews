CREATE TABLE "qr_source_placement" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "qr_source_id" UUID NOT NULL,
    "context_id" UUID NOT NULL,
    "effective_from" TIMESTAMPTZ(6) NOT NULL,
    "ended_at" TIMESTAMPTZ(6),
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "qr_source_placement_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "qr_source_placement_interval_check" CHECK ("ended_at" IS NULL OR "ended_at" > "effective_from"),
    CONSTRAINT "qr_source_placement_qr_source_id_fkey" FOREIGN KEY ("qr_source_id") REFERENCES "qr_source"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "qr_source_placement_context_id_fkey" FOREIGN KEY ("context_id") REFERENCES "governed_distribution_context"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "qr_source_placement_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "qr_source_placement_qr_source_id_effective_from_idx"
    ON "qr_source_placement"("qr_source_id", "effective_from");
CREATE INDEX "qr_source_placement_context_id_ended_at_idx"
    ON "qr_source_placement"("context_id", "ended_at");
CREATE UNIQUE INDEX "qr_source_placement_one_current_per_source"
    ON "qr_source_placement"("qr_source_id") WHERE "ended_at" IS NULL;
CREATE UNIQUE INDEX "qr_source_placement_one_operational_source_per_room"
    ON "qr_source_placement"("context_id") WHERE "ended_at" IS NULL;

INSERT INTO "qr_source_placement" (
    "qr_source_id", "context_id", "effective_from", "ended_at", "created_by_id", "created_at"
)
SELECT DISTINCT ON (binding."qr_source_id", binding."effective_from")
    binding."qr_source_id", binding."context_id", binding."effective_from", binding."ended_at",
    binding."created_by_id", binding."created_at"
FROM "qr_source_binding" AS binding
WHERE binding."context_id" IS NOT NULL
ORDER BY binding."qr_source_id", binding."effective_from", binding."created_at";

CREATE OR REPLACE FUNCTION "assert_qr_source_lifecycle_transition"() RETURNS trigger AS $$
BEGIN
  IF OLD."status" = 'RETIRED' THEN
    RAISE EXCEPTION 'retired QR source lifecycle is immutable' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW."status" = 'ACTIVE' AND NOT EXISTS (
    SELECT 1 FROM "qr_source_placement" placement
    JOIN "governed_distribution_context" context ON context."id" = placement."context_id"
    WHERE placement."qr_source_id" = NEW."id" AND placement."ended_at" IS NULL
      AND context."active" = true
  ) AND NOT EXISTS (
    SELECT 1 FROM "qr_source_binding" binding
    JOIN "survey_version" version ON version."id" = binding."survey_version_id"
    JOIN "survey_template" template ON template."id" = version."survey_template_id"
    WHERE binding."qr_source_id" = NEW."id" AND binding."ended_at" IS NULL
      AND version."status" = 'PUBLISHED' AND template."status" = 'ACTIVE'
  ) THEN
    RAISE EXCEPTION 'active QR source requires a current placement or distributable binding'
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW."status" = 'RETIRED' THEN
    UPDATE "qr_source_placement"
    SET "ended_at" = COALESCE(NEW."retired_at", CURRENT_TIMESTAMP)
    WHERE "qr_source_id" = NEW."id" AND "ended_at" IS NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
