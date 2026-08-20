CREATE TYPE "ResponseContextSnapshotRole" AS ENUM (
  'HOSPITAL', 'BUILDING', 'FLOOR', 'ROOM', 'SERVICE_POINT', 'PRIMARY_OWNER', 'LEGACY_CONTEXT'
);

CREATE TABLE "context_ownership_assignment" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "administration_reference" UUID NOT NULL DEFAULT gen_random_uuid(),
  "room_context_id" UUID NOT NULL,
  "owner_context_id" UUID NOT NULL,
  "effective_from" TIMESTAMPTZ(6) NOT NULL,
  "effective_to" TIMESTAMPTZ(6),
  "change_reason" VARCHAR(200) NOT NULL,
  "created_by_id" UUID NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "context_ownership_assignment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "context_ownership_assignment_interval_check" CHECK ("effective_to" IS NULL OR "effective_to" > "effective_from"),
  CONSTRAINT "context_ownership_assignment_not_self_check" CHECK ("room_context_id" <> "owner_context_id"),
  CONSTRAINT "context_ownership_assignment_version_check" CHECK ("version" > 0),
  CONSTRAINT "context_ownership_assignment_room_context_id_fkey" FOREIGN KEY ("room_context_id") REFERENCES "governed_distribution_context"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "context_ownership_assignment_owner_context_id_fkey" FOREIGN KEY ("owner_context_id") REFERENCES "governed_distribution_context"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "context_ownership_assignment_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "context_ownership_assignment_administration_reference_key" ON "context_ownership_assignment"("administration_reference");
CREATE UNIQUE INDEX "context_ownership_assignment_one_current_key" ON "context_ownership_assignment"("room_context_id") WHERE "effective_to" IS NULL;
CREATE INDEX "context_ownership_assignment_room_context_id_effective_idx" ON "context_ownership_assignment"("room_context_id", "effective_from", "effective_to");
CREATE INDEX "context_ownership_assignment_owner_context_id_effective_idx" ON "context_ownership_assignment"("owner_context_id", "effective_from", "effective_to");
ALTER TABLE "context_ownership_assignment" ADD CONSTRAINT "context_ownership_assignment_no_overlap" EXCLUDE USING gist (
  "room_context_id" WITH =,
  tstzrange("effective_from", COALESCE("effective_to", 'infinity'::timestamptz), '[)') WITH &&
) DEFERRABLE INITIALLY IMMEDIATE;

CREATE OR REPLACE FUNCTION validate_context_ownership_assignment() RETURNS trigger AS $$
DECLARE room_type text; owner_type text; room_active boolean; owner_active boolean;
BEGIN
  SELECT "type"::text, "active" INTO room_type, room_active FROM "governed_distribution_context" WHERE "id" = NEW."room_context_id";
  SELECT "type"::text, "active" INTO owner_type, owner_active FROM "governed_distribution_context" WHERE "id" = NEW."owner_context_id";
  IF room_type IS DISTINCT FROM 'ROOM' THEN RAISE EXCEPTION 'OWNERSHIP_SUBJECT_NOT_ROOM' USING ERRCODE = '23514'; END IF;
  IF owner_type IS NULL OR owner_type NOT IN ('DEPARTMENT', 'CLINIC', 'UNIT') THEN RAISE EXCEPTION 'INVALID_ROOM_OWNER_TYPE' USING ERRCODE = '23514'; END IF;
  IF TG_OP = 'INSERT' OR NEW."room_context_id" IS DISTINCT FROM OLD."room_context_id" OR NEW."owner_context_id" IS DISTINCT FROM OLD."owner_context_id" OR NEW."effective_from" IS DISTINCT FROM OLD."effective_from" THEN
    IF NOT room_active THEN RAISE EXCEPTION 'ROOM_INACTIVE' USING ERRCODE = '23514'; END IF;
    IF NOT owner_active THEN RAISE EXCEPTION 'ROOM_OWNER_INACTIVE' USING ERRCODE = '23514'; END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "context_ownership_assignment_valid_guard" BEFORE INSERT OR UPDATE ON "context_ownership_assignment" FOR EACH ROW EXECUTE FUNCTION validate_context_ownership_assignment();

CREATE OR REPLACE FUNCTION protect_context_ownership_assignment() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'ROOM_OWNERSHIP_IMMUTABLE' USING ERRCODE = '23514'; END IF;
  IF OLD."effective_to" IS NOT NULL OR NEW."effective_to" IS NULL OR
     NEW."id" IS DISTINCT FROM OLD."id" OR NEW."administration_reference" IS DISTINCT FROM OLD."administration_reference" OR
     NEW."room_context_id" IS DISTINCT FROM OLD."room_context_id" OR NEW."owner_context_id" IS DISTINCT FROM OLD."owner_context_id" OR
     NEW."effective_from" IS DISTINCT FROM OLD."effective_from" OR NEW."change_reason" IS DISTINCT FROM OLD."change_reason" OR
     NEW."created_by_id" IS DISTINCT FROM OLD."created_by_id" OR NEW."created_at" IS DISTINCT FROM OLD."created_at" OR
     NEW."version" <> OLD."version" + 1 THEN
    RAISE EXCEPTION 'ROOM_OWNERSHIP_IMMUTABLE' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "context_ownership_assignment_immutable_guard" BEFORE UPDATE OR DELETE ON "context_ownership_assignment" FOR EACH ROW EXECUTE FUNCTION protect_context_ownership_assignment();

CREATE TABLE "survey_response_context_snapshot" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "survey_response_id" UUID NOT NULL,
  "ownership_assignment_id" UUID,
  "schema_version" INTEGER NOT NULL,
  "captured_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "survey_response_context_snapshot_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "survey_response_context_snapshot_schema_check" CHECK ("schema_version" > 0),
  CONSTRAINT "survey_response_context_snapshot_response_key" UNIQUE ("survey_response_id"),
  CONSTRAINT "survey_response_context_snapshot_response_fkey" FOREIGN KEY ("survey_response_id") REFERENCES "survey_response"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "survey_response_context_snapshot_ownership_fkey" FOREIGN KEY ("ownership_assignment_id") REFERENCES "context_ownership_assignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "survey_response_context_snapshot_ownership_idx" ON "survey_response_context_snapshot"("ownership_assignment_id");

CREATE TABLE "survey_response_context_snapshot_node" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "snapshot_id" UUID NOT NULL,
  "role" "ResponseContextSnapshotRole" NOT NULL,
  "sequence" INTEGER NOT NULL,
  "context_id" UUID,
  "context_revision_id" UUID,
  "context_reference" UUID NOT NULL,
  "context_type" "GovernedContextType" NOT NULL,
  "machine_code" VARCHAR(80) NOT NULL,
  "display_code" VARCHAR(80),
  "name_tr" VARCHAR(200),
  "name_ar" VARCHAR(200),
  "name_en" VARCHAR(200),
  CONSTRAINT "survey_response_context_snapshot_node_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "survey_response_context_snapshot_node_sequence_check" CHECK ("sequence" >= 0),
  CONSTRAINT "survey_response_context_snapshot_node_snapshot_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "survey_response_context_snapshot"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "survey_response_context_snapshot_node_context_fkey" FOREIGN KEY ("context_id") REFERENCES "governed_distribution_context"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "survey_response_context_snapshot_node_revision_fkey" FOREIGN KEY ("context_revision_id") REFERENCES "governed_context_revision"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "survey_response_context_snapshot_node_role_key" UNIQUE ("snapshot_id", "role"),
  CONSTRAINT "survey_response_context_snapshot_node_sequence_key" UNIQUE ("snapshot_id", "sequence")
);
CREATE INDEX "survey_response_context_snapshot_node_context_idx" ON "survey_response_context_snapshot_node"("context_type", "context_reference");

CREATE OR REPLACE FUNCTION reject_immutable_row_change() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'IMMUTABLE_RESPONSE_CONTEXT_SNAPSHOT' USING ERRCODE = '23514';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "survey_response_context_snapshot_immutable_guard" BEFORE UPDATE OR DELETE ON "survey_response_context_snapshot" FOR EACH ROW EXECUTE FUNCTION reject_immutable_row_change();
CREATE TRIGGER "survey_response_context_snapshot_node_immutable_guard" BEFORE UPDATE OR DELETE ON "survey_response_context_snapshot_node" FOR EACH ROW EXECUTE FUNCTION reject_immutable_row_change();
