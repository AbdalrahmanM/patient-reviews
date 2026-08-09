CREATE TYPE "SurveyResponseAnswerType" AS ENUM ('RATING', 'FREE_TEXT', 'SINGLE_CHOICE');

CREATE TABLE "survey_response" (
  "id" UUID NOT NULL,
  "public_reference" UUID NOT NULL,
  "survey_version_id" UUID NOT NULL,
  "qr_source_id" UUID NOT NULL,
  "qr_source_binding_id" UUID NOT NULL,
  "locale" "SurveyLocale" NOT NULL,
  "idempotency_key_hash" CHAR(64) NOT NULL,
  "request_payload_hash" CHAR(64) NOT NULL,
  "received_at" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "survey_response_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "survey_response_hashes_check" CHECK (
    "idempotency_key_hash" ~ '^[0-9a-f]{64}$' AND "request_payload_hash" ~ '^[0-9a-f]{64}$'
  )
);

CREATE TABLE "survey_response_answer" (
  "id" UUID NOT NULL,
  "response_id" UUID NOT NULL,
  "question_id" UUID NOT NULL,
  "answer_type" "SurveyResponseAnswerType" NOT NULL,
  "rating_value" INTEGER,
  "text_value" VARCHAR(1000),
  "selected_option_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "survey_response_answer_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "survey_response_answer_typed_value_check" CHECK (
    ("answer_type" = 'RATING' AND "rating_value" IS NOT NULL AND "text_value" IS NULL AND "selected_option_id" IS NULL) OR
    ("answer_type" = 'FREE_TEXT' AND "rating_value" IS NULL AND "text_value" IS NOT NULL AND "selected_option_id" IS NULL) OR
    ("answer_type" = 'SINGLE_CHOICE' AND "rating_value" IS NULL AND "text_value" IS NULL AND "selected_option_id" IS NOT NULL)
  )
);

CREATE UNIQUE INDEX "survey_response_public_reference_key" ON "survey_response"("public_reference");
CREATE UNIQUE INDEX "survey_response_idempotency_key_hash_key" ON "survey_response"("idempotency_key_hash");
CREATE INDEX "survey_response_survey_version_id_received_at_idx" ON "survey_response"("survey_version_id", "received_at");
CREATE INDEX "survey_response_qr_source_id_received_at_idx" ON "survey_response"("qr_source_id", "received_at");
CREATE INDEX "survey_response_qr_source_binding_id_idx" ON "survey_response"("qr_source_binding_id");
CREATE INDEX "survey_response_received_at_idx" ON "survey_response"("received_at");
CREATE UNIQUE INDEX "survey_response_answer_response_id_question_id_key" ON "survey_response_answer"("response_id", "question_id");
CREATE INDEX "survey_response_answer_question_id_idx" ON "survey_response_answer"("question_id");
CREATE INDEX "survey_response_answer_selected_option_id_idx" ON "survey_response_answer"("selected_option_id");

ALTER TABLE "survey_response" ADD CONSTRAINT "survey_response_survey_version_id_fkey" FOREIGN KEY ("survey_version_id") REFERENCES "survey_version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "survey_response" ADD CONSTRAINT "survey_response_qr_source_id_fkey" FOREIGN KEY ("qr_source_id") REFERENCES "qr_source"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "survey_response" ADD CONSTRAINT "survey_response_qr_source_binding_id_fkey" FOREIGN KEY ("qr_source_binding_id") REFERENCES "qr_source_binding"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "survey_response_answer" ADD CONSTRAINT "survey_response_answer_response_id_fkey" FOREIGN KEY ("response_id") REFERENCES "survey_response"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "survey_response_answer" ADD CONSTRAINT "survey_response_answer_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "survey_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "survey_response_answer" ADD CONSTRAINT "survey_response_answer_selected_option_id_fkey" FOREIGN KEY ("selected_option_id") REFERENCES "question_option"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION enforce_response_attribution_and_answer() RETURNS trigger AS $$
DECLARE expected_version UUID; expected_source UUID; question_type "SurveyQuestionType"; option_question UUID;
BEGIN
  IF TG_TABLE_NAME = 'survey_response' THEN
    SELECT "survey_version_id", "qr_source_id" INTO expected_version, expected_source FROM "qr_source_binding" WHERE "id" = NEW."qr_source_binding_id";
    IF expected_version IS DISTINCT FROM NEW."survey_version_id" OR expected_source IS DISTINCT FROM NEW."qr_source_id" THEN RAISE EXCEPTION 'response attribution mismatch'; END IF;
  ELSE
    SELECT q."survey_version_id", q."type" INTO expected_version, question_type FROM "survey_question" q WHERE q."id" = NEW."question_id";
    IF expected_version IS DISTINCT FROM (SELECT r."survey_version_id" FROM "survey_response" r WHERE r."id" = NEW."response_id") OR question_type::text <> NEW."answer_type"::text THEN RAISE EXCEPTION 'answer question mismatch'; END IF;
    IF NEW."selected_option_id" IS NOT NULL THEN
      SELECT "question_id" INTO option_question FROM "question_option" WHERE "id" = NEW."selected_option_id";
      IF option_question IS DISTINCT FROM NEW."question_id" THEN RAISE EXCEPTION 'answer option mismatch'; END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER "survey_response_attribution_guard" AFTER INSERT OR UPDATE ON "survey_response" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION enforce_response_attribution_and_answer();
CREATE CONSTRAINT TRIGGER "survey_response_answer_guard" AFTER INSERT OR UPDATE ON "survey_response_answer" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION enforce_response_attribution_and_answer();

CREATE FUNCTION prevent_accepted_response_mutation() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'accepted responses are immutable'; END; $$ LANGUAGE plpgsql;
CREATE TRIGGER "survey_response_immutable" BEFORE UPDATE OR DELETE ON "survey_response" FOR EACH ROW EXECUTE FUNCTION prevent_accepted_response_mutation();
CREATE TRIGGER "survey_response_answer_immutable" BEFORE UPDATE OR DELETE ON "survey_response_answer" FOR EACH ROW EXECUTE FUNCTION prevent_accepted_response_mutation();
