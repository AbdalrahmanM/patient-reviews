CREATE TYPE "FacilityIssueCategory" AS ENUM ('BATHROOM', 'AIR_CONDITIONING', 'ELECTRICITY_LIGHTING', 'BED', 'TV', 'CLEANING', 'FURNITURE', 'OTHER');
CREATE TYPE "FacilityIssueSubcategory" AS ENUM ('WATER_LEAK', 'TOILET', 'SINK', 'HOT_WATER', 'ODOR', 'NOT_WORKING', 'TOO_HOT', 'TOO_COLD', 'NOISE', 'ROOM_CLEANING', 'BATHROOM_CLEANING', 'WASTE', 'LINEN', 'OTHER');
CREATE TYPE "FacilityIssueStatus" AS ENUM ('NEW', 'ACKNOWLEDGED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED', 'DUPLICATE');
CREATE TYPE "FacilityIssuePriority" AS ENUM ('LOW', 'NORMAL', 'HIGH');
CREATE TYPE "FacilityIssueChannel" AS ENUM ('ROOM_QR', 'STAFF');

CREATE TABLE "facility_issue" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "administration_reference" UUID NOT NULL DEFAULT gen_random_uuid(),
  "room_context_id" UUID NOT NULL, "category" "FacilityIssueCategory" NOT NULL, "subcategory" "FacilityIssueSubcategory",
  "status" "FacilityIssueStatus" NOT NULL DEFAULT 'NEW', "priority" "FacilityIssuePriority" NOT NULL DEFAULT 'NORMAL',
  "source_channel" "FacilityIssueChannel" NOT NULL, "safe_summary" VARCHAR(500), "created_at" TIMESTAMPTZ(6) NOT NULL,
  "acknowledged_at" TIMESTAMPTZ(6), "assigned_at" TIMESTAMPTZ(6), "started_at" TIMESTAMPTZ(6), "resolved_at" TIMESTAMPTZ(6),
  "closed_at" TIMESTAMPTZ(6), "cancelled_at" TIMESTAMPTZ(6), "version" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "facility_issue_pkey" PRIMARY KEY ("id"), CONSTRAINT "facility_issue_administration_reference_key" UNIQUE ("administration_reference"),
  CONSTRAINT "facility_issue_version_check" CHECK ("version" > 0),
  CONSTRAINT "facility_issue_room_context_id_fkey" FOREIGN KEY ("room_context_id") REFERENCES "governed_distribution_context"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "facility_issue_status_created_at_administration_reference_idx" ON "facility_issue"("status", "created_at", "administration_reference");
CREATE INDEX "facility_issue_room_context_id_category_subcategory_status_idx" ON "facility_issue"("room_context_id", "category", "subcategory", "status");
CREATE UNIQUE INDEX "facility_issue_one_active_problem_key" ON "facility_issue"("room_context_id", "category", "subcategory") NULLS NOT DISTINCT WHERE "status" IN ('NEW', 'ACKNOWLEDGED', 'ASSIGNED', 'IN_PROGRESS');

CREATE TABLE "facility_issue_occurrence" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "issue_id" UUID NOT NULL, "qr_source_id" UUID NOT NULL,
  "category" "FacilityIssueCategory" NOT NULL, "subcategory" "FacilityIssueSubcategory", "description" VARCHAR(500),
  "channel" "FacilityIssueChannel" NOT NULL, "reported_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "facility_issue_occurrence_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "facility_issue_occurrence_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "facility_issue"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "facility_issue_occurrence_qr_source_id_fkey" FOREIGN KEY ("qr_source_id") REFERENCES "qr_source"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "facility_issue_occurrence_issue_id_reported_at_idx" ON "facility_issue_occurrence"("issue_id", "reported_at");
CREATE INDEX "facility_issue_occurrence_qr_source_id_reported_at_idx" ON "facility_issue_occurrence"("qr_source_id", "reported_at");

CREATE TABLE "facility_issue_location_snapshot" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "issue_id" UUID NOT NULL, "ownership_assignment_id" UUID,
  "schema_version" INTEGER NOT NULL, "captured_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "facility_issue_location_snapshot_pkey" PRIMARY KEY ("id"), CONSTRAINT "facility_issue_location_snapshot_issue_id_key" UNIQUE ("issue_id"),
  CONSTRAINT "facility_issue_location_snapshot_schema_check" CHECK ("schema_version" > 0),
  CONSTRAINT "facility_issue_location_snapshot_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "facility_issue"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "facility_issue_location_snapshot_ownership_assignment_id_fkey" FOREIGN KEY ("ownership_assignment_id") REFERENCES "context_ownership_assignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "facility_issue_location_snapshot_ownership_assignment_id_idx" ON "facility_issue_location_snapshot"("ownership_assignment_id");

CREATE TABLE "facility_issue_location_snapshot_node" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "snapshot_id" UUID NOT NULL, "role" "ResponseContextSnapshotRole" NOT NULL, "sequence" INTEGER NOT NULL,
  "context_id" UUID, "context_revision_id" UUID, "context_reference" UUID NOT NULL, "context_type" "GovernedContextType" NOT NULL,
  "machine_code" VARCHAR(80) NOT NULL, "display_code" VARCHAR(80), "name_tr" VARCHAR(200), "name_ar" VARCHAR(200), "name_en" VARCHAR(200),
  CONSTRAINT "facility_issue_location_snapshot_node_pkey" PRIMARY KEY ("id"), CONSTRAINT "facility_issue_location_snapshot_node_sequence_check" CHECK ("sequence" >= 0),
  CONSTRAINT "facility_issue_location_snapshot_node_snapshot_id_role_key" UNIQUE ("snapshot_id", "role"), CONSTRAINT "facility_issue_location_snapshot_node_snapshot_id_sequence_key" UNIQUE ("snapshot_id", "sequence"),
  CONSTRAINT "facility_issue_location_snapshot_node_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "facility_issue_location_snapshot"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "facility_issue_location_snapshot_node_context_id_fkey" FOREIGN KEY ("context_id") REFERENCES "governed_distribution_context"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "facility_issue_location_snapshot_node_context_revision_id_fkey" FOREIGN KEY ("context_revision_id") REFERENCES "governed_context_revision"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "facility_issue_location_snapshot_node_context_type_context__idx" ON "facility_issue_location_snapshot_node"("context_type", "context_reference");

CREATE TABLE "facility_issue_status_history" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "issue_id" UUID NOT NULL, "previous_status" "FacilityIssueStatus" NOT NULL,
  "new_status" "FacilityIssueStatus" NOT NULL, "actor_id" UUID NOT NULL, "reason" VARCHAR(500), "occurred_at" TIMESTAMPTZ(6) NOT NULL,
  "correlation_id" VARCHAR(128) NOT NULL, CONSTRAINT "facility_issue_status_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "facility_issue_status_history_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "facility_issue"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "facility_issue_status_history_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "facility_issue_status_history_issue_id_occurred_at_idx" ON "facility_issue_status_history"("issue_id", "occurred_at");

CREATE OR REPLACE FUNCTION reject_facility_issue_evidence_change() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'IMMUTABLE_FACILITY_ISSUE_EVIDENCE' USING ERRCODE = '23514'; END; $$ LANGUAGE plpgsql;
CREATE TRIGGER "facility_issue_occurrence_immutable_guard" BEFORE UPDATE OR DELETE ON "facility_issue_occurrence" FOR EACH ROW EXECUTE FUNCTION reject_facility_issue_evidence_change();
CREATE TRIGGER "facility_issue_location_snapshot_immutable_guard" BEFORE UPDATE OR DELETE ON "facility_issue_location_snapshot" FOR EACH ROW EXECUTE FUNCTION reject_facility_issue_evidence_change();
CREATE TRIGGER "facility_issue_location_snapshot_node_immutable_guard" BEFORE UPDATE OR DELETE ON "facility_issue_location_snapshot_node" FOR EACH ROW EXECUTE FUNCTION reject_facility_issue_evidence_change();
CREATE TRIGGER "facility_issue_status_history_immutable_guard" BEFORE UPDATE OR DELETE ON "facility_issue_status_history" FOR EACH ROW EXECUTE FUNCTION reject_facility_issue_evidence_change();

INSERT INTO "permission" ("id", "code", "description", "data_class", "status", "is_system", "created_at", "updated_at") VALUES
  (gen_random_uuid(), 'facility_issue.read', 'Read authorized facility issues', 'CONFIDENTIAL', 'ACTIVE', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'facility_issue.update_status', 'Update authorized facility issue status', 'RESTRICTED_SENSITIVE', 'ACTIVE', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'facility_issue.assign', 'Assign an authorized facility issue', 'RESTRICTED_SENSITIVE', 'ACTIVE', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'facility_issue.close', 'Close an authorized facility issue', 'RESTRICTED_SENSITIVE', 'ACTIVE', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO UPDATE SET "description" = EXCLUDED."description", "data_class" = EXCLUDED."data_class", "status" = 'ACTIVE', "is_system" = true;

INSERT INTO "role_permission" ("role_id", "permission_id")
SELECT role."id", permission."id" FROM "role" role CROSS JOIN "permission" permission
WHERE (role."code" = 'SUPER_ADMIN' AND permission."code" IN ('facility_issue.read', 'facility_issue.update_status', 'facility_issue.assign', 'facility_issue.close'))
   OR (role."code" = 'GENERAL_MANAGER' AND permission."code" = 'facility_issue.read')
ON CONFLICT DO NOTHING;
