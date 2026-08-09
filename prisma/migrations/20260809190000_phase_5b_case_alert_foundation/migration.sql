CREATE TYPE "FollowUpCasePriority" AS ENUM ('MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "FollowUpCaseStatus" AS ENUM ('NEW', 'IN_REVIEW', 'CONTACT_PENDING', 'CONTACTED', 'RESOLVED', 'CLOSED', 'REOPENED');
CREATE TYPE "CaseActivityType" AS ENUM ('CREATED', 'STATUS_CHANGED', 'ASSIGNED', 'NOTE_ADDED');
CREATE TYPE "DailyAlertBatchStatus" AS ENUM ('PENDING_DELIVERY', 'RECIPIENT_UNRESOLVED');
CREATE TYPE "IntegrationOutboxState" AS ENUM ('PENDING', 'CLAIMED', 'DELIVERED', 'TERMINAL_FAILURE');

CREATE TABLE "follow_up_case" (
  "id" UUID NOT NULL, "administration_reference" UUID NOT NULL, "response_id" UUID NOT NULL,
  "category" "SurveyCategory" NOT NULL, "priority" "FollowUpCasePriority" NOT NULL,
  "status" "FollowUpCaseStatus" NOT NULL DEFAULT 'NEW', "department_reference" UUID,
  "unit_reference" UUID, "floor_reference" UUID, "location_reference" UUID, "assigned_to_id" UUID,
  "opened_at" TIMESTAMPTZ(6) NOT NULL, "acknowledged_at" TIMESTAMPTZ(6),
  "resolved_at" TIMESTAMPTZ(6), "closed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL, "version" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "follow_up_case_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "follow_up_case_timestamps_check" CHECK (
    ("status" <> 'NEW' OR "acknowledged_at" IS NULL) AND
    ("resolved_at" IS NULL OR "resolved_at" >= "opened_at") AND
    ("closed_at" IS NULL OR ("resolved_at" IS NOT NULL AND "closed_at" >= "resolved_at"))
  )
);
CREATE TABLE "follow_up_case_trigger" (
  "case_id" UUID NOT NULL, "answer_id" UUID NOT NULL, "rating_value" INTEGER NOT NULL,
  CONSTRAINT "follow_up_case_trigger_pkey" PRIMARY KEY ("case_id", "answer_id"),
  CONSTRAINT "follow_up_case_trigger_rating_check" CHECK ("rating_value" BETWEEN 1 AND 3)
);
CREATE TABLE "case_activity" (
  "id" UUID NOT NULL, "case_id" UUID NOT NULL, "activity_type" "CaseActivityType" NOT NULL,
  "actor_id" UUID, "from_status" "FollowUpCaseStatus", "to_status" "FollowUpCaseStatus",
  "reason_code" VARCHAR(80), "summary" VARCHAR(1000), "correlation_id" VARCHAR(128) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "case_activity_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "daily_low_rating_alert_batch" (
  "id" UUID NOT NULL, "batch_reference" UUID NOT NULL, "reporting_date" DATE NOT NULL,
  "recipient_role_code" VARCHAR(80), "scope_type" "ScopeType" NOT NULL, "scope_reference_id" UUID,
  "status" "DailyAlertBatchStatus" NOT NULL, "eligible_at" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "daily_low_rating_alert_batch_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "daily_low_rating_alert_item" (
  "batch_id" UUID NOT NULL, "case_id" UUID NOT NULL, "trigger_count" INTEGER NOT NULL,
  CONSTRAINT "daily_low_rating_alert_item_pkey" PRIMARY KEY ("batch_id", "case_id"),
  CONSTRAINT "daily_low_rating_alert_item_count_check" CHECK ("trigger_count" > 0)
);
CREATE TABLE "integration_outbox_event" (
  "id" UUID NOT NULL, "event_type" VARCHAR(120) NOT NULL, "schema_version" INTEGER NOT NULL DEFAULT 1,
  "aggregate_type" VARCHAR(80) NOT NULL, "aggregate_id" UUID NOT NULL, "payload" JSONB NOT NULL,
  "state" "IntegrationOutboxState" NOT NULL DEFAULT 'PENDING', "available_at" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "integration_outbox_event_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "follow_up_case_administration_reference_key" ON "follow_up_case"("administration_reference");
CREATE UNIQUE INDEX "follow_up_case_response_id_key" ON "follow_up_case"("response_id");
CREATE INDEX "follow_up_case_status_priority_created_at_administration_reference_idx" ON "follow_up_case"("status", "priority", "created_at", "administration_reference");
CREATE INDEX "follow_up_case_department_reference_status_created_at_idx" ON "follow_up_case"("department_reference", "status", "created_at");
CREATE INDEX "follow_up_case_category_status_created_at_idx" ON "follow_up_case"("category", "status", "created_at");
CREATE UNIQUE INDEX "follow_up_case_trigger_answer_id_key" ON "follow_up_case_trigger"("answer_id");
CREATE INDEX "case_activity_case_id_created_at_idx" ON "case_activity"("case_id", "created_at");
CREATE UNIQUE INDEX "daily_low_rating_alert_batch_batch_reference_key" ON "daily_low_rating_alert_batch"("batch_reference");
CREATE UNIQUE INDEX "daily_alert_batch_identity_key" ON "daily_low_rating_alert_batch"("reporting_date", COALESCE("recipient_role_code", ''), "scope_type", COALESCE("scope_reference_id", '00000000-0000-0000-0000-000000000000'::uuid));
CREATE INDEX "daily_low_rating_alert_batch_status_eligible_at_idx" ON "daily_low_rating_alert_batch"("status", "eligible_at");
CREATE INDEX "integration_outbox_event_state_available_at_idx" ON "integration_outbox_event"("state", "available_at");
CREATE INDEX "integration_outbox_event_aggregate_type_aggregate_id_idx" ON "integration_outbox_event"("aggregate_type", "aggregate_id");

ALTER TABLE "follow_up_case" ADD CONSTRAINT "follow_up_case_response_id_fkey" FOREIGN KEY ("response_id") REFERENCES "survey_response"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "follow_up_case" ADD CONSTRAINT "follow_up_case_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "follow_up_case_trigger" ADD CONSTRAINT "follow_up_case_trigger_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "follow_up_case"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "follow_up_case_trigger" ADD CONSTRAINT "follow_up_case_trigger_answer_id_fkey" FOREIGN KEY ("answer_id") REFERENCES "survey_response_answer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "case_activity" ADD CONSTRAINT "case_activity_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "follow_up_case"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "case_activity" ADD CONSTRAINT "case_activity_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "daily_low_rating_alert_item" ADD CONSTRAINT "daily_low_rating_alert_item_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "daily_low_rating_alert_batch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "daily_low_rating_alert_item" ADD CONSTRAINT "daily_low_rating_alert_item_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "follow_up_case"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION prevent_case_activity_mutation() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'case activity is append-only'; END; $$ LANGUAGE plpgsql;
CREATE TRIGGER "case_activity_immutable" BEFORE UPDATE OR DELETE ON "case_activity" FOR EACH ROW EXECUTE FUNCTION prevent_case_activity_mutation();

CREATE FUNCTION enforce_case_trigger_origin() RETURNS trigger AS $$
BEGIN
  IF (SELECT "response_id" FROM "survey_response_answer" WHERE "id" = NEW."answer_id") IS DISTINCT FROM
     (SELECT "response_id" FROM "follow_up_case" WHERE "id" = NEW."case_id") THEN
    RAISE EXCEPTION 'case trigger response mismatch';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE CONSTRAINT TRIGGER "follow_up_case_trigger_origin_guard" AFTER INSERT OR UPDATE ON "follow_up_case_trigger" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION enforce_case_trigger_origin();
