-- Add a stable semantic classification for how a survey is intended to be distributed.
CREATE TYPE "SurveyPurpose" AS ENUM ('GENERAL', 'ROOM_EXPERIENCE');

ALTER TABLE "survey_template"
ADD COLUMN "purpose" "SurveyPurpose" NOT NULL DEFAULT 'GENERAL';

-- Governed backfill: an existing template is a Room Experience survey only when
-- one of its versions has actually been bound to an explicit ROOM context.
UPDATE "survey_template" AS template
SET "purpose" = 'ROOM_EXPERIENCE'
WHERE EXISTS (
  SELECT 1
  FROM "survey_version" AS version
  INNER JOIN "qr_source_binding" AS binding
    ON binding."survey_version_id" = version."id"
  INNER JOIN "governed_distribution_context" AS context
    ON context."id" = binding."context_id"
  WHERE version."survey_template_id" = template."id"
    AND context."type" = 'ROOM'
);

CREATE INDEX "survey_template_purpose_status_administration_reference_idx"
ON "survey_template"("purpose", "status", "administration_reference");
