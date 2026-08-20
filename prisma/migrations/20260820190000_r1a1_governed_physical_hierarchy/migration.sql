ALTER TYPE "GovernedContextType" ADD VALUE IF NOT EXISTS 'BUILDING';

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "governed_distribution_context" ADD COLUMN "display_code" VARCHAR(80);

CREATE TABLE "governed_context_revision" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "context_id" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "display_code" VARCHAR(80),
    "name_tr" VARCHAR(200) NOT NULL,
    "name_ar" VARCHAR(200) NOT NULL,
    "name_en" VARCHAR(200) NOT NULL,
    "physical_parent_context_id" UUID,
    "effective_from" TIMESTAMPTZ(6) NOT NULL,
    "effective_to" TIMESTAMPTZ(6),
    "change_reason" VARCHAR(80) NOT NULL,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "governed_context_revision_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "governed_context_revision_revision_check" CHECK ("revision" > 0),
    CONSTRAINT "governed_context_revision_effective_interval_check"
      CHECK ("effective_to" IS NULL OR "effective_to" > "effective_from")
);

ALTER TABLE "governed_context_revision"
  ADD CONSTRAINT "governed_context_revision_context_id_fkey"
  FOREIGN KEY ("context_id") REFERENCES "governed_distribution_context"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "governed_context_revision"
  ADD CONSTRAINT "governed_context_revision_physical_parent_context_id_fkey"
  FOREIGN KEY ("physical_parent_context_id") REFERENCES "governed_distribution_context"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "governed_context_revision"
  ADD CONSTRAINT "governed_context_revision_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "governed_context_revision_context_id_revision_key"
  ON "governed_context_revision"("context_id", "revision");
CREATE UNIQUE INDEX "governed_context_revision_one_current_key"
  ON "governed_context_revision"("context_id") WHERE "effective_to" IS NULL;
CREATE INDEX "governed_context_revision_context_id_effective_from_effective_to_idx"
  ON "governed_context_revision"("context_id", "effective_from", "effective_to");
CREATE INDEX "governed_context_revision_parent_current_context_idx"
  ON "governed_context_revision"("physical_parent_context_id", "effective_to", "context_id");
ALTER TABLE "governed_context_revision"
  ADD CONSTRAINT "governed_context_revision_no_overlap"
  EXCLUDE USING gist (
    "context_id" WITH =,
    tstzrange("effective_from", COALESCE("effective_to", 'infinity'::timestamptz), '[)') WITH &&
  ) DEFERRABLE INITIALLY IMMEDIATE;

INSERT INTO "governed_context_revision" (
  "context_id", "revision", "display_code", "name_tr", "name_ar", "name_en",
  "physical_parent_context_id", "effective_from", "change_reason", "created_at"
)
SELECT
  context."id", 1, context."display_code", context."name_tr", context."name_ar", context."name_en",
  context."parent_id", context."created_at", 'INITIAL_BACKFILL', CURRENT_TIMESTAMP
FROM "governed_distribution_context" AS context;

CREATE OR REPLACE FUNCTION enforce_governed_context_acyclic()
RETURNS trigger AS $$
DECLARE
  invalid_cycle boolean;
BEGIN
  IF NEW."parent_id" IS NULL THEN
    RETURN NULL;
  END IF;
  WITH RECURSIVE ancestry AS (
    SELECT parent."id", parent."parent_id", ARRAY[parent."id"] AS path, false AS repeated
    FROM "governed_distribution_context" AS parent
    WHERE parent."id" = NEW."parent_id"
    UNION ALL
    SELECT parent."id", parent."parent_id", ancestry.path || parent."id",
           parent."id" = ANY(ancestry.path)
    FROM "governed_distribution_context" AS parent
    JOIN ancestry ON parent."id" = ancestry."parent_id"
    WHERE NOT ancestry.repeated
  )
  SELECT EXISTS (
    SELECT 1 FROM ancestry WHERE "id" = NEW."id" OR repeated
  ) INTO invalid_cycle;
  IF invalid_cycle THEN
    RAISE EXCEPTION 'CONTEXT_HIERARCHY_CYCLE' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER "governed_context_acyclic_guard"
AFTER INSERT OR UPDATE OF "parent_id" ON "governed_distribution_context"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION enforce_governed_context_acyclic();

CREATE OR REPLACE FUNCTION protect_governed_context_revision()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'CONTEXT_REVISION_IMMUTABLE' USING ERRCODE = '23514';
  END IF;
  IF OLD."effective_to" IS NOT NULL OR NEW."effective_to" IS NULL OR
     NEW."id" IS DISTINCT FROM OLD."id" OR
     NEW."context_id" IS DISTINCT FROM OLD."context_id" OR
     NEW."revision" IS DISTINCT FROM OLD."revision" OR
     NEW."display_code" IS DISTINCT FROM OLD."display_code" OR
     NEW."name_tr" IS DISTINCT FROM OLD."name_tr" OR
     NEW."name_ar" IS DISTINCT FROM OLD."name_ar" OR
     NEW."name_en" IS DISTINCT FROM OLD."name_en" OR
     NEW."physical_parent_context_id" IS DISTINCT FROM OLD."physical_parent_context_id" OR
     NEW."effective_from" IS DISTINCT FROM OLD."effective_from" OR
     NEW."change_reason" IS DISTINCT FROM OLD."change_reason" OR
     NEW."created_by_id" IS DISTINCT FROM OLD."created_by_id" OR
     NEW."created_at" IS DISTINCT FROM OLD."created_at" THEN
    RAISE EXCEPTION 'CONTEXT_REVISION_IMMUTABLE' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "governed_context_revision_immutable_guard"
BEFORE UPDATE OR DELETE ON "governed_context_revision"
FOR EACH ROW EXECUTE FUNCTION protect_governed_context_revision();
